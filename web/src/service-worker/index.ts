// Copyright (C) 2026 Vadim N. Cherashev
// SPDX-License-Identifier: GPL-3.0-or-later

/// <reference no-default-lib="true" />
/// <reference lib="esnext" />
/// <reference lib="webworker" />

import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self } from '$app/service-worker';

const CACHE = `mibt-cache-${version}`;

function scopedUrl(relativePath: string): string {
	const cleaned = relativePath.replace(/^\/+/, '');
	return new URL(cleaned, self.registration.scope).href;
}

const PRECACHE_PATHS = [
	'index.html',
	...immutable.map((item) => item.path),
	...assets.map((item) => item.path)
];

self.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(CACHE);
			const urls = Array.from(new Set(PRECACHE_PATHS.map(scopedUrl)));
			await cache.addAll(urls);
			await self.skipWaiting();
		})()
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const keys = await caches.keys();
			await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
			await self.clients.claim();
		})()
	);
});

self.addEventListener('fetch', (event) => {
	const request = event.request;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);

			if (request.mode === 'navigate') {
				try {
					const network = await fetch(request);
					if (network.ok) return network;
				} catch {
					// Offline: fall back to cached SPA shell
				}
				const shell = await cache.match(scopedUrl('index.html'));
				if (shell) return shell;
				return new Response('Offline', { status: 503, statusText: 'Offline' });
			}

			const cached = await cache.match(request);
			if (cached) return cached;

			try {
				const response = await fetch(request);
				if (response.ok && response.type === 'basic') {
					await cache.put(request, response.clone());
				}
				return response;
			} catch {
				return new Response('', { status: 504, statusText: 'Offline' });
			}
		})()
	);
});

self.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const openParam = (event.notification.data as { open?: string } | undefined)?.open;
	const target = openParam
		? new URL(`./?open=${encodeURIComponent(openParam)}`, self.registration.scope).href
		: self.registration.scope;

	event.waitUntil(
		(async () => {
			const windowClients = await self.clients.matchAll({
				type: 'window',
				includeUncontrolled: true
			});
			for (const client of windowClients) {
				if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
					await client.focus();
					if ('navigate' in client) {
						await client.navigate(target);
					}
					return;
				}
			}
			await self.clients.openWindow(target);
		})()
	);
});
