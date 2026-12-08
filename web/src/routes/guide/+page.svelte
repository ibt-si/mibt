<!-- Copyright (C) 2026 Vadim N. Cherashev -->
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
	import { guideOffersTest } from '#lib/data/entities.ts';
	import { journal } from '#lib/state/journal.svelte.ts';
	import GuideView from '#lib/ui/screens/GuideView.svelte';
</script>

<GuideView offerTest={guideOffersTest(journal.ui)} />
