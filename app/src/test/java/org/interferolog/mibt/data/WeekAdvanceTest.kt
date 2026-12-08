// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

package org.interferolog.mibt.data

import android.app.Application
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.runBlocking
import org.interferolog.mibt.domain.Letter
import org.interferolog.mibt.domain.PhaseAnswers
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [28], application = Application::class)
class WeekAdvanceTest {
    private lateinit var db: MibtDatabase
    private lateinit var repo: JournalRepository

    @Before
    fun setUp() {
        val context = ApplicationProvider.getApplicationContext<Application>()
        db = Room.inMemoryDatabaseBuilder(context, MibtDatabase::class.java)
            .allowMainThreadQueries()
            .build()
        repo = JournalRepository(db)
    }

    @After
    fun tearDown() {
        db.close()
    }

    @Test
    fun saveCalibrationUpdatesSingleRowEvenUnderRepeatedWrites() = runBlocking {
        repo.startCycle(
            PhaseAnswers(moneyCoversMonth = true, noOverdue = true, items = List(7) { Letter.A }),
            durationMillis = 60_000L,
            now = 1_000L,
        )
        val cycle = db.journal().activeCycle()!!
        val attempt = db.journal().attempts(cycle.id).single()

        (1..5).map { step ->
            async { repo.saveCalibration(attempt.id, 0, "Ответ $step") }
        }.awaitAll()
        repo.saveCalibration(attempt.id, 0, "Итоговый ответ")

        val rows = db.journal().calibration(attempt.id).filter { it.questionIndex == 0 }
        assertEquals(1, rows.size)
        assertEquals("Итоговый ответ", rows.single().text)
    }

    @Test
    fun advanceBlocksUntilMarkerAndAllThreeAnswersArePresent() = runBlocking {
        repo.startCycle(
            PhaseAnswers(moneyCoversMonth = true, noOverdue = true, items = List(7) { Letter.A }),
            durationMillis = 60_000L,
            now = 1_000L,
        )
        val cycle = db.journal().activeCycle()!!
        val attempt = db.journal().attempts(cycle.id).single()

        // Neither marker nor answers
        assertEquals(AdvanceResult.Blocked, repo.advance(cycle, attempt, 2_000L))

        // Marker confirmed, but only 2 answers
        repo.confirmMarker(attempt.id)
        repo.saveCalibration(attempt.id, 0, "Первый")
        repo.saveCalibration(attempt.id, 1, "Второй")
        val confirmed = db.journal().attempts(cycle.id).single()
        assertEquals(AdvanceResult.Blocked, repo.advance(cycle, confirmed, 3_000L))

        // Third answer blank
        repo.saveCalibration(attempt.id, 2, "   ")
        assertEquals(AdvanceResult.Blocked, repo.advance(cycle, confirmed, 4_000L))

        // Third answer filled -> advances from week 1 to week 2
        repo.saveCalibration(attempt.id, 2, "Третий")
        val result = repo.advance(cycle, confirmed, 5_000L)
        assertEquals(AdvanceResult.NextWeek(completedWeek = 1, nextWeek = 2), result)

        val attempts = db.journal().attempts(cycle.id).sortedBy { it.weekNumber }
        assertEquals(2, attempts.size)
        assertEquals("COMPLETED", attempts[0].status)
        assertEquals(2, attempts[1].weekNumber)
        assertEquals("ACTIVE", attempts[1].status)
    }

    @Test
    fun advanceCompletesCycleOnFinalWeek() = runBlocking {
        val cycleId = db.journal().insertCycle(
            CycleEntity(
                startedAt = 1_000L,
                routeKind = "BASIC",
                weekOrder = "12",
                status = "ACTIVE",
                fullCycleCompleted = false,
            ),
        )
        val attemptId = db.journal().insertAttempt(
            WeekAttemptEntity(
                cycleId = cycleId,
                weekNumber = 12,
                attempt = 1,
                status = "ACTIVE",
                markerConfirmed = true,
                startedAt = 1_000L,
            ),
        )
        (0..2).forEach { repo.saveCalibration(attemptId, it, "Ответ $it") }

        val cycle = db.journal().activeCycle()!!
        val attempt = db.journal().attempts(cycleId).single()
        val result = repo.advance(cycle, attempt, 9_000L)

        assertEquals(AdvanceResult.CycleCompleted(completedWeek = 12), result)
        assertTrue(db.journal().hasCompletedFullCycle())
    }

    @Test
    fun advanceIsIdempotentOnDuplicateCall() = runBlocking {
        repo.startCycle(
            PhaseAnswers(moneyCoversMonth = true, noOverdue = true, items = List(7) { Letter.A }),
            durationMillis = 60_000L,
            now = 1_000L,
        )
        val cycle = db.journal().activeCycle()!!
        val attempt = db.journal().attempts(cycle.id).single()
        repo.confirmMarker(attempt.id)
        (0..2).forEach { repo.saveCalibration(attempt.id, it, "Ответ $it") }
        val confirmed = db.journal().attempts(cycle.id).single()

        assertEquals(
            AdvanceResult.NextWeek(completedWeek = 1, nextWeek = 2),
            repo.advance(cycle, confirmed, 2_000L),
        )
        assertEquals(
            AdvanceResult.Blocked,
            repo.advance(cycle, confirmed, 2_100L),
        )

        val week2Attempts = db.journal().attempts(cycle.id).filter { it.weekNumber == 2 }
        assertEquals(1, week2Attempts.size)
        assertEquals("ACTIVE", week2Attempts.single().status)
    }

    @Test
    fun advanceUsesFreshMarkerStateFromDatabase() = runBlocking {
        repo.startCycle(
            PhaseAnswers(moneyCoversMonth = true, noOverdue = true, items = List(7) { Letter.A }),
            durationMillis = 60_000L,
            now = 1_000L,
        )
        val cycle = db.journal().activeCycle()!!
        val staleAttempt = db.journal().attempts(cycle.id).single()
        repo.confirmMarker(staleAttempt.id)
        (0..2).forEach { repo.saveCalibration(staleAttempt.id, it, "Ответ $it") }

        val result = repo.advance(cycle, staleAttempt, 3_000L)
        assertEquals(AdvanceResult.NextWeek(completedWeek = 1, nextWeek = 2), result)
    }

    @Test
    fun advancePersistsProvidedAnswersInSameTransaction() = runBlocking {
        repo.startCycle(
            PhaseAnswers(moneyCoversMonth = true, noOverdue = true, items = List(7) { Letter.A }),
            durationMillis = 60_000L,
            now = 1_000L,
        )
        val cycle = db.journal().activeCycle()!!
        val attempt = db.journal().attempts(cycle.id).single()
        repo.confirmMarker(attempt.id)

        val result = repo.advance(
            cycle = cycle,
            attempt = attempt,
            now = 4_000L,
            answers = listOf("Первый", "Второй", "Третий"),
        )
        assertEquals(AdvanceResult.NextWeek(completedWeek = 1, nextWeek = 2), result)

        val saved = db.journal().calibration(attempt.id).sortedBy { it.questionIndex }.map { it.text }
        assertEquals(listOf("Первый", "Второй", "Третий"), saved)
    }
}
