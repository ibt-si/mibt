// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

import type { MeaningRingEntity } from './entities';

export interface RingSavePlan {
	readonly insert: MeaningRingEntity | null;
	readonly update: MeaningRingEntity | null;
}

/** One row per cycle and ring index: the highest id is the latest save. */
export function latestRings(rings: readonly MeaningRingEntity[]): MeaningRingEntity[] {
	const grouped = new Map<string, MeaningRingEntity>();
	for (const row of rings) {
		const key = `${row.cycleId}:${row.ring}`;
		const prev = grouped.get(key);
		if (!prev || (row.id ?? 0) > (prev.id ?? 0)) {
			grouped.set(key, row);
		}
	}
	return Array.from(grouped.values()).sort((a, b) =>
		a.cycleId !== b.cycleId ? a.cycleId - b.cycleId : a.ring - b.ring
	);
}

/**
 * Same cycle and ring index updates the latest row. A new index is inserted.
 * The plan does not allocate an id; the caller inserts without an id.
 */
export function planRingSave(
	existing: readonly MeaningRingEntity[],
	incoming: MeaningRingEntity
): RingSavePlan {
	const current = latestRings(existing).find(
		(r) => r.cycleId === incoming.cycleId && r.ring === incoming.ring
	);
	if (!current || current.id === undefined) {
		const { id: _ignored, ...rest } = incoming;
		return { insert: rest, update: null };
	}
	return { insert: null, update: { ...incoming, id: current.id } };
}

export async function saveMeaningRing(
	existing: readonly MeaningRingEntity[],
	insert: (ring: MeaningRingEntity) => Promise<void>,
	update: (ring: MeaningRingEntity) => Promise<void>,
	incoming: MeaningRingEntity
): Promise<void> {
	const plan = planRingSave(existing, incoming);
	if (plan.update !== null) {
		await update(plan.update);
	} else if (plan.insert !== null) {
		await insert(plan.insert);
	}
}
