<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { journal } from '#lib/state/journal.svelte.ts';
	import Field from '#lib/ui/components/Field.svelte';
	import MetricCard from '#lib/ui/components/MetricCard.svelte';
	import NoCycleNotice from '#lib/ui/components/NoCycleNotice.svelte';
	import ScreenColumn from '#lib/ui/components/ScreenColumn.svelte';
	import SectionCard from '#lib/ui/components/SectionCard.svelte';
	import SymbolIcon from '#lib/ui/icons/SymbolIcon.svelte';

	let recording = $state(false);
	let silence = $state(-1);
	let silenceEndAt = $state<number | null>(null);
	let outcome = $state('');
	let takeReady = $state(false);
	let takeLabel = $state('');
	let pendingAudio = $state<{ mimeType: string; blob: Blob } | null>(null);
	let micFallbackNote = $state<string | null>(null);

	let mediaRecorder: MediaRecorder | null = null;
	let mediaStream: MediaStream | null = null;
	let chunks: BlobPart[] = [];
	let pendingFinalize: Promise<void> | null = null;
	let resolveFinalize: (() => void) | null = null;

	// Local playback state for recent 5 takes
	let playingId = $state<number | null>(null);
	let audioEl: HTMLAudioElement | null = null;
	let activeObjectUrl: string | null = null;
	let audioAvailable = $state<Record<number, boolean>>({});

	let recent = $derived(journal.ui.rehearsals.slice(0, 5));

	// Check which of the recent 5 takes have locally stored audio blobs
	$effect(() => {
		const ids = recent.map((r) => r.id).filter((id): id is number => id !== undefined);
		let cancelled = false;
		void (async () => {
			const next: Record<number, boolean> = {};
			for (const id of ids) {
				const blob = await journal.getRehearsalAudio(id);
				next[id] = blob !== null;
			}
			if (!cancelled) audioAvailable = next;
		})();
		return () => {
			cancelled = true;
		};
	});

	// Timestamp-driven 10-second silence timer
	$effect(() => {
		const endAt = silenceEndAt;
		if (endAt === null) return;
		const tick = () => {
			const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
			silence = left;
			if (left === 0) {
				silenceEndAt = null;
			}
		};
		tick();
		const id = setInterval(tick, 200);
		return () => clearInterval(id);
	});

	// Cleanup microphone tracks and playback on unmount
	$effect(() => {
		return () => {
			forceCleanupTracks();
			stopPlayback();
		};
	});

	function releaseStream(stream: MediaStream | null) {
		if (!stream) return;
		for (const track of stream.getTracks()) track.stop();
		if (mediaStream === stream) mediaStream = null;
	}

	function stopRecordingGracefully() {
		const recorder = mediaRecorder;
		const stream = mediaStream;
		mediaRecorder = null;
		if (recorder && recorder.state !== 'inactive') {
			pendingFinalize = new Promise<void>((resolve) => {
				resolveFinalize = resolve;
			});
			try {
				recorder.stop();
			} catch {
				releaseStream(stream);
				resolveFinalize?.();
				resolveFinalize = null;
				pendingFinalize = null;
			}
		} else {
			releaseStream(stream);
		}
	}

	function forceCleanupTracks() {
		const recorder = mediaRecorder;
		const stream = mediaStream;
		mediaRecorder = null;
		if (recorder && recorder.state !== 'inactive') {
			recorder.onstop = null;
			recorder.ondataavailable = null;
			try {
				recorder.stop();
			} catch {
				// ignore
			}
		}
		releaseStream(stream);
		resolveFinalize?.();
		resolveFinalize = null;
		pendingFinalize = null;
	}

	function stopPlayback() {
		if (audioEl) {
			audioEl.pause();
			audioEl = null;
		}
		if (activeObjectUrl) {
			URL.revokeObjectURL(activeObjectUrl);
			activeObjectUrl = null;
		}
		playingId = null;
	}

	function pickMimeType(): string {
		if (typeof MediaRecorder === 'undefined') return '';
		for (const mime of ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm']) {
			if (MediaRecorder.isTypeSupported(mime)) return mime;
		}
		return '';
	}

	function startSilenceCountdown() {
		takeReady = true;
		silence = 10;
		silenceEndAt = Date.now() + 10_000;
	}

	async function toggleTake() {
		if (!recording) {
			micFallbackNote = null;
			pendingAudio = null;
			takeReady = false;
			silence = -1;
			silenceEndAt = null;
			takeLabel = `indexeddb://${Date.now()}`;

			if (
				typeof navigator === 'undefined' ||
				!navigator.mediaDevices?.getUserMedia ||
				typeof MediaRecorder === 'undefined'
			) {
				micFallbackNote = 'Микрофон недоступен в этом браузере — можно провести дубль с таймером тишины без записи звука.';
				recording = true;
				return;
			}

			try {
				const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
				mediaStream = stream;
				chunks = [];
				const mimeType = pickMimeType();
				const recorder = mimeType
					? new MediaRecorder(stream, { mimeType })
					: new MediaRecorder(stream);
				recorder.ondataavailable = (ev) => {
					if (ev.data.size > 0) chunks.push(ev.data);
				};
				recorder.onstop = () => {
					const actualType = recorder.mimeType || mimeType || 'audio/webm';
					if (chunks.length > 0) {
						pendingAudio = {
							mimeType: actualType,
							blob: new Blob(chunks, { type: actualType })
						};
					}
					chunks = [];
					releaseStream(stream);
					resolveFinalize?.();
					resolveFinalize = null;
					pendingFinalize = null;
				};
				recorder.start();
				mediaRecorder = recorder;
				recording = true;
			} catch {
				// Microphone denied or absent: still allow running the take and 10-second silence timer.
				micFallbackNote =
					'Доступ к микрофону не выдан — дубль идёт без аудиозаписи, таймер 10 секунд тишины работает.';
				recording = true;
			}
		} else {
			stopRecordingGracefully();
			recording = false;
			startSilenceCountdown();
		}
	}

	async function commitOutcome(silenceHeld: boolean) {
		if (!takeReady || silence !== 0) return;
		if (pendingFinalize) await pendingFinalize;
		await journal.saveRehearsal(takeLabel || `take-${Date.now()}`, silenceHeld, outcome, pendingAudio);
		outcome = '';
		silence = -1;
		silenceEndAt = null;
		takeReady = false;
		pendingAudio = null;
		takeLabel = '';
	}

	async function togglePlayTake(rehearsalId: number) {
		if (playingId === rehearsalId) {
			stopPlayback();
			return;
		}
		stopPlayback();
		const blob = await journal.getRehearsalAudio(rehearsalId);
		if (!blob) {
			journal.showNotice('Для этого дубля нет аудиозаписи.');
			return;
		}
		const url = URL.createObjectURL(blob);
		const el = new Audio(url);
		activeObjectUrl = url;
		audioEl = el;
		playingId = rehearsalId;
		el.onended = () => stopPlayback();
		el.onerror = () => {
			stopPlayback();
			journal.showNotice('Не удалось воспроизвести дубль.');
		};
		try {
			await el.play();
		} catch {
			stopPlayback();
			journal.showNotice('Не удалось воспроизвести дубль.');
		}
	}
</script>

{#if journal.ui.cycle === null}
	<NoCycleNotice />
{:else}
	<ScreenColumn>
		<div class="m3-outlined-note">
			Фраза с ценой, точка, десять секунд тишины. Диктофон не уходит с устройства.
		</div>

		<SectionCard tone={recording ? 'error' : 'surface'}>
			{#if recording}
				<span class="m3-badge m3-badge--solid-error">Идёт запись</span>
			{/if}
			{#if micFallbackNote}
				<p class="m3-meta-text">{micFallbackNote}</p>
			{/if}
			<button type="button" class="m3-btn m3-btn--filled m3-btn--full" onclick={toggleTake}>
				{recording ? 'Точка' : 'Начать дубль'}
			</button>
		</SectionCard>

		{#if silence >= 0}
			<MetricCard
				value={String(silence)}
				caption="секунд тишины после точки"
				status={silence === 0
					? 'Десять секунд выдержаны — зафиксируйте исход.'
					: 'Держите тишину.'}
				tone={silence === 0 ? 'primary' : 'tertiary'}
			/>
		{/if}

		<SectionCard>
			<Field label="Исход паузы" value={outcome} onValue={(v) => (outcome = v)} multiline />
			<div class="m3-action-group m3-action-group--stacked">
				<button
					type="button"
					class="m3-btn m3-btn--filled m3-btn--full"
					disabled={!takeReady || silence !== 0}
					onclick={() => commitOutcome(true)}
				>
					Тишина удержана
				</button>
				<button
					type="button"
					class="m3-btn m3-btn--tonal m3-btn--full"
					disabled={!takeReady || silence !== 0}
					onclick={() => commitOutcome(false)}
				>
					После точки прозвучало слово
				</button>
			</div>
		</SectionCard>

		{#if recent.length > 0}
			<div class="m3-section-header">
				<h2 class="m3-title-large-emphasized">Последние дубли</h2>
			</div>
			<div class="m3-segmented-group">
				{#each recent as item (item.id ?? item.createdAt)}
					<div class="m3-segmented-item">
						<div class="m3-list-row">
							<span class={['m3-badge', item.silenceHeld ? 'm3-badge--primary' : 'm3-badge--tertiary']}>
								{item.silenceHeld ? 'Тишина' : 'Слово'}
							</span>
							<div class="m3-list-row__body">
								<span class="m3-body-large">{item.outcome.trim() || 'Без заметки'}</span>
							</div>
							{#if item.id !== undefined && audioAvailable[item.id]}
								<button
									type="button"
									class="m3-icon-btn"
									aria-label={playingId === item.id ? 'Остановить дубль' : 'Прослушать дубль'}
									onclick={() => togglePlayTake(item.id!)}
								>
									<SymbolIcon name={playingId === item.id ? 'PauseFilled' : 'PlayArrowFilled'} />
								</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</ScreenColumn>
{/if}
