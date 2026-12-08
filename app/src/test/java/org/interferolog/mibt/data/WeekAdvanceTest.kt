// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

package org.interferolog.mibt.data

import android.app.Application
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.interferolog.mibt.activeAttempt
import org.interferolog.mibt.currentWeekNumber
import org.interferolog.mibt.domain.Letter
import org.interferolog.mibt.domain.PhaseAnswers
import org.interferolog.mibt.navigation.HomeDestination
import org.interferolog.mibt.navigation.guideOffersTest
import org.interferolog.mibt.navigation.homeDestination
import org.interferolog.mibt.ui.markerNeedsRepair
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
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

    @Test
    fun completingRouteShowsMaintenanceOnHomeAndEnablesMaintenanceWorkflow() = runBlocking {
        val initial = repo.observe().first()
        assertNull(initial.cycle)
        assertEquals(HomeDestination.GUIDE, initial.homeDestination())
        assertTrue(initial.guideOffersTest())

        val start = 1_000L
        repo.startCycle(
            PhaseAnswers(moneyCoversMonth = true, noOverdue = true, items = List(7) { Letter.A }),
            durationMillis = 60_000L,
            now = start,
        )
        val activeUi = repo.observe().first()
        assertEquals(1, activeUi.currentWeekNumber())
        assertEquals(HomeDestination.WEEK, activeUi.homeDestination())
        assertFalse(activeUi.guideOffersTest())

        var now = start
        for (expectedWeek in 1..12) {
            val currentUi = repo.observe().first()
            val cycle = currentUi.cycle!!
            val attempt = currentUi.activeAttempt()!!
            assertEquals(expectedWeek, attempt.weekNumber)
            assertTrue(repo.confirmMarker(attempt.id))
            now += 1_000L
            val result = repo.advance(
                cycle = cycle,
                attempt = attempt,
                now = now,
                answers = listOf("Ответ 1", "Ответ 2", "Ответ 3"),
            )
            if (expectedWeek < 12) {
                assertEquals(AdvanceResult.NextWeek(expectedWeek, expectedWeek + 1), result)
            } else {
                assertEquals(AdvanceResult.CycleCompleted(12), result)
            }
        }

        val completedUi = repo.observe().first()
        val completedCycle = completedUi.cycle
        assertNotNull(completedCycle)
        assertEquals("COMPLETED", completedCycle!!.status)
        assertEquals(now, completedCycle.completedAt)
        assertTrue(completedCycle.fullCycleCompleted)
        assertNull(completedUi.currentWeekNumber())
        assertNull(completedUi.activeAttempt())
        assertEquals(HomeDestination.MAINTENANCE, completedUi.homeDestination())
        assertFalse(completedUi.guideOffersTest())

        val fourteenDays = 14L * 24 * 60 * 60 * 1000
        assertFalse(markerNeedsRepair(completedUi, marker = 1, nowMillis = now + fourteenDays))
        assertTrue(markerNeedsRepair(completedUi, marker = 1, nowMillis = now + fourteenDays + 1))

        val markTime = now + fourteenDays + 60_000L
        repo.logMaintenance(
            MaintenanceLogEntity(
                cycleId = completedCycle.id,
                rhythm = "DAY",
                atMillis = markTime,
                note = "Проверка трёх точек",
            ),
        )
        repo.setMarker(
            MarkerCheckEntity(
                cycleId = completedCycle.id,
                marker = 1,
                marked = true,
                atMillis = markTime,
            ),
        )

        val maintainedUi = repo.observe().first()
        assertEquals(1, maintainedUi.maintenance.size)
        assertEquals("DAY", maintainedUi.maintenance.single().rhythm)
        assertFalse(markerNeedsRepair(maintainedUi, marker = 1, nowMillis = markTime + 60_000L))
        assertTrue(markerNeedsRepair(maintainedUi, marker = 2, nowMillis = markTime + 60_000L))

        val repairStart = markTime + 60_000L
        repo.startCycle(
            PhaseAnswers(moneyCoversMonth = true, noOverdue = true, items = List(7) { Letter.V }),
            durationMillis = 45_000L,
            now = repairStart,
        )
        val repairUi = repo.observe().first()
        val repairCycle = repairUi.cycle!!
        assertEquals("ACTIVE", repairCycle.status)
        assertEquals("REPAIR_V", repairCycle.routeKind)
        assertEquals(10, repairUi.currentWeekNumber())
        assertEquals(HomeDestination.WEEK, repairUi.homeDestination())
        assertFalse(repairUi.guideOffersTest())
        assertFalse(markerNeedsRepair(repairUi, marker = 1, nowMillis = repairStart + fourteenDays + 1))
    }

    @Test
    fun completedCycleRejectsWeekProgressionWrites() = runBlocking {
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
        val cycle = db.journal().cycle(cycleId)!!
        val attempt = db.journal().attempt(attemptId)!!
        assertEquals(
            AdvanceResult.CycleCompleted(12),
            repo.advance(cycle, attempt, 5_000L, listOf("Один", "Два", "Три")),
        )

        repo.saveCalibration(attemptId, 0, "Перезаписано")
        assertEquals("Один", db.journal().calibration(attemptId).first { it.questionIndex == 0 }.text)

        assertFalse(repo.confirmMarker(attemptId))
        assertFalse(repo.repeatWeek(attempt, 6_000L))
        assertEquals(1, db.journal().attempts(cycleId).size)
        assertEquals(AdvanceResult.Blocked, repo.advance(cycle, attempt, 6_000L))

        repo.setVacation(cycleId, true)
        assertFalse(db.journal().cycle(cycleId)!!.vacation)
    }
}
