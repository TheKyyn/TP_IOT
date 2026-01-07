<script>
	import { onMount, onDestroy } from 'svelte';

	let ws = null;
	let connectionStatus = $state('disconnected');

	let lastEvent = $state(null);

	let buttonCounters = $state({});

	let timeline = $state([]);
	const MAX_TIMELINE = 20;

	function formatTime(timestamp) {
		if (!timestamp) return '--:--:--';
		const date = new Date(timestamp);
		return date.toLocaleTimeString('fr-FR', {
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit'
		});
	}

	function formatDateTime(timestamp) {
		if (!timestamp) return '--';
		const date = new Date(timestamp);
		return date.toLocaleString('fr-FR', {
			day: '2-digit',
			month: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit'
		});
	}

	function getButtonColor(action) {
		const colors = {
			'button': '#3b82f6',
			'press': '#22c55e',
			'release': '#ef4444',
			'left': '#f59e0b',
			'right': '#8b5cf6',
			'start': '#06b6d4',
			'score': '#ec4899'
		};
		return colors[action?.toLowerCase()] || '#6b7280';
	}

	function getButtonIcon(action) {
		const icons = {
			'button': '🔘',
			'press': '👇',
			'release': '👆',
			'left': '⬅️',
			'right': '➡️',
			'start': '▶️',
			'score': '🎯'
		};
		return icons[action?.toLowerCase()] || '⚡';
	}

	onMount(() => {
		connectWebSocket();
	});

	onDestroy(() => {
		if (ws) {
			ws.close();
		}
	});

	function connectWebSocket() {
		connectionStatus = 'connecting';
		ws = new WebSocket('ws://localhost:8081');

		ws.onopen = () => {
			connectionStatus = 'connected';
			console.log('WebSocket connecté (Flipper)');
		};

		ws.onmessage = (event) => {
			try {
				const data = JSON.parse(event.data);

				if (data.type !== 'flipper') return;

				console.log('Flipper event:', data);

				lastEvent = data;

				const counterKey = `${data.deviceId}:${data.action}`;
				buttonCounters[counterKey] = (buttonCounters[counterKey] || 0) + 1;
				buttonCounters = { ...buttonCounters };

				timeline = [data, ...timeline].slice(0, MAX_TIMELINE);

			} catch (e) {
				console.error('Erreur parsing message:', e);
			}
		};

		ws.onclose = () => {
			connectionStatus = 'disconnected';
			console.log('WebSocket déconnecté, reconnexion dans 3s...');
			setTimeout(connectWebSocket, 3000);
		};

		ws.onerror = (error) => {
			console.error('Erreur WebSocket:', error);
			connectionStatus = 'error';
		};
	}

	let sortedCounters = $derived(() => {
		return Object.entries(buttonCounters)
			.map(([key, count]) => {
				const [deviceId, action] = key.split(':');
				return { deviceId, action, count, key };
			})
			.sort((a, b) => b.count - a.count);
	});

	let totalEvents = $derived(() => {
		return Object.values(buttonCounters).reduce((sum, count) => sum + count, 0);
	});
</script>

<svelte:head>
	<title>Flipper Events - IoT Dashboard</title>
</svelte:head>

<main>
	<header>
		<div class="header-left">
			<a href="/" class="back-link">← Météo</a>
			<h1>🎮 Flipper Events</h1>
		</div>
		<div class="connection-status" class:connected={connectionStatus === 'connected'} class:error={connectionStatus === 'error'}>
			<span class="status-dot"></span>
			{connectionStatus === 'connected' ? 'Connecté' : connectionStatus === 'connecting' ? 'Connexion...' : 'Déconnecté'}
		</div>
	</header>

	<div class="dashboard">
		<!-- Dernier événement -->
		<section class="last-event-section">
			<h2>Dernier événement</h2>
			{#if lastEvent}
				<div class="last-event-card">
					<div class="event-icon" style="background-color: {getButtonColor(lastEvent.action)}">
						{getButtonIcon(lastEvent.action)}
					</div>
					<div class="event-details">
						<div class="event-action">{lastEvent.action || 'N/A'}</div>
						<div class="event-device">{lastEvent.deviceId}</div>
						<div class="event-time">{formatDateTime(lastEvent.timestamp)}</div>
						{#if lastEvent.value !== undefined}
							<div class="event-value">Valeur: {lastEvent.value}</div>
						{/if}
						{#if lastEvent.raw}
							<div class="event-raw">Raw: {lastEvent.raw}</div>
						{/if}
					</div>
				</div>
			{:else}
				<div class="no-data">En attente d'événements...</div>
			{/if}
		</section>

		<!-- Compteurs par bouton -->
		<section class="counters-section">
			<h2>Compteurs par bouton <span class="total-badge">{totalEvents()} total</span></h2>
			{#if sortedCounters().length > 0}
				<div class="counters-grid">
					{#each sortedCounters() as { deviceId, action, count }}
						<div class="counter-card">
							<div class="counter-icon" style="background-color: {getButtonColor(action)}">
								{getButtonIcon(action)}
							</div>
							<div class="counter-info">
								<div class="counter-action">{action}</div>
								<div class="counter-device">{deviceId}</div>
							</div>
							<div class="counter-value">{count}</div>
						</div>
					{/each}
				</div>
			{:else}
				<div class="no-data">Aucun compteur</div>
			{/if}
		</section>

		<!-- Timeline -->
		<section class="timeline-section">
			<h2>Timeline <span class="timeline-badge">{timeline.length} / {MAX_TIMELINE}</span></h2>
			{#if timeline.length > 0}
				<div class="timeline">
					{#each timeline as event, index}
						<div class="timeline-item" class:latest={index === 0}>
							<div class="timeline-dot" style="background-color: {getButtonColor(event.action)}"></div>
							<div class="timeline-content">
								<div class="timeline-header">
									<span class="timeline-icon">{getButtonIcon(event.action)}</span>
									<span class="timeline-action">{event.action}</span>
									<span class="timeline-device">{event.deviceId}</span>
								</div>
								<div class="timeline-time">{formatTime(event.timestamp)}</div>
								{#if event.value !== undefined}
									<div class="timeline-value">val: {event.value}</div>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{:else}
				<div class="no-data">Timeline vide</div>
			{/if}
		</section>
	</div>

	<!-- Documentation du payload -->
	<section class="payload-doc">
		<h2>Format du payload Flipper</h2>
		<div class="doc-content">
			<p><strong>Topic:</strong> <code>flipper/&lt;deviceId&gt;/&lt;action&gt;</code></p>
			<p><strong>Exemple:</strong> <code>flipper/flip01/button</code></p>
			<div class="payload-example">
				<pre>{JSON.stringify({
	"type": "flipper",
	"topic": "flipper/flip01/button",
	"deviceId": "flip01",
	"action": "button",
	"timestamp": Date.now(),
	"value": 1
}, null, 2)}</pre>
			</div>
			<p class="doc-note">Les actions observées peuvent inclure: button, press, release, left, right, start, score...</p>
		</div>
	</section>
</main>

<style>
	main {
		max-width: 1400px;
		margin: 0 auto;
		padding: 2rem;
	}

	header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 2rem;
		flex-wrap: wrap;
		gap: 1rem;
	}

	.header-left {
		display: flex;
		align-items: center;
		gap: 1.5rem;
	}

	.back-link {
		color: #94a3b8;
		text-decoration: none;
		font-size: 0.9rem;
		padding: 0.5rem 1rem;
		background: rgba(255, 255, 255, 0.05);
		border-radius: 0.5rem;
		transition: all 0.2s;
	}

	.back-link:hover {
		color: #fff;
		background: rgba(255, 255, 255, 0.1);
	}

	h1 {
		font-size: 2rem;
		font-weight: 700;
		background: linear-gradient(135deg, #f59e0b 0%, #ef4444 100%);
		-webkit-background-clip: text;
		-webkit-text-fill-color: transparent;
		background-clip: text;
	}

	h2 {
		font-size: 1.1rem;
		font-weight: 600;
		margin-bottom: 1rem;
		color: #e2e8f0;
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.connection-status {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 1rem;
		background: rgba(255, 255, 255, 0.1);
		border-radius: 2rem;
		font-size: 0.875rem;
	}

	.status-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: #ef4444;
		animation: pulse 2s infinite;
	}

	.connection-status.connected .status-dot {
		background: #4ade80;
	}

	@keyframes pulse {
		0%, 100% { opacity: 1; }
		50% { opacity: 0.5; }
	}

	.dashboard {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.5rem;
		margin-bottom: 2rem;
	}

	section {
		background: rgba(255, 255, 255, 0.05);
		border-radius: 1rem;
		border: 1px solid rgba(255, 255, 255, 0.1);
		padding: 1.5rem;
		backdrop-filter: blur(10px);
	}

	.last-event-section {
		grid-column: 1 / -1;
	}

	.last-event-card {
		display: flex;
		align-items: center;
		gap: 1.5rem;
		padding: 1.5rem;
		background: rgba(255, 255, 255, 0.03);
		border-radius: 0.75rem;
		border: 1px solid rgba(255, 255, 255, 0.05);
	}

	.event-icon {
		width: 80px;
		height: 80px;
		border-radius: 1rem;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 2.5rem;
		flex-shrink: 0;
	}

	.event-details {
		flex: 1;
	}

	.event-action {
		font-size: 1.5rem;
		font-weight: 700;
		text-transform: uppercase;
		margin-bottom: 0.25rem;
	}

	.event-device {
		font-size: 1rem;
		color: #94a3b8;
		font-family: monospace;
		margin-bottom: 0.5rem;
	}

	.event-time {
		font-size: 0.875rem;
		color: #64748b;
	}

	.event-value, .event-raw {
		font-size: 0.875rem;
		color: #60a5fa;
		margin-top: 0.25rem;
		font-family: monospace;
	}

	.total-badge, .timeline-badge {
		font-size: 0.75rem;
		padding: 0.25rem 0.5rem;
		background: rgba(255, 255, 255, 0.1);
		border-radius: 1rem;
		font-weight: 400;
		color: #94a3b8;
	}

	.counters-grid {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		max-height: 400px;
		overflow-y: auto;
	}

	.counter-card {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.75rem 1rem;
		background: rgba(255, 255, 255, 0.03);
		border-radius: 0.5rem;
		border: 1px solid rgba(255, 255, 255, 0.05);
	}

	.counter-icon {
		width: 40px;
		height: 40px;
		border-radius: 0.5rem;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.25rem;
		flex-shrink: 0;
	}

	.counter-info {
		flex: 1;
	}

	.counter-action {
		font-weight: 600;
		text-transform: uppercase;
		font-size: 0.9rem;
	}

	.counter-device {
		font-size: 0.75rem;
		color: #64748b;
		font-family: monospace;
	}

	.counter-value {
		font-size: 1.5rem;
		font-weight: 700;
		color: #4ade80;
		min-width: 60px;
		text-align: right;
	}

	.timeline {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-height: 400px;
		overflow-y: auto;
	}

	.timeline-item {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		padding: 0.5rem;
		background: rgba(255, 255, 255, 0.02);
		border-radius: 0.5rem;
		transition: all 0.2s;
	}

	.timeline-item.latest {
		background: rgba(255, 255, 255, 0.05);
		border: 1px solid rgba(255, 255, 255, 0.1);
	}

	.timeline-dot {
		width: 12px;
		height: 12px;
		border-radius: 50%;
		flex-shrink: 0;
		margin-top: 4px;
	}

	.timeline-content {
		flex: 1;
	}

	.timeline-header {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.25rem;
	}

	.timeline-icon {
		font-size: 1rem;
	}

	.timeline-action {
		font-weight: 600;
		text-transform: uppercase;
		font-size: 0.8rem;
	}

	.timeline-device {
		font-size: 0.75rem;
		color: #64748b;
		font-family: monospace;
	}

	.timeline-time {
		font-size: 0.75rem;
		color: #94a3b8;
	}

	.timeline-value {
		font-size: 0.7rem;
		color: #60a5fa;
		font-family: monospace;
	}

	.no-data {
		text-align: center;
		padding: 2rem;
		color: #64748b;
		font-style: italic;
	}

	.payload-doc {
		margin-top: 2rem;
	}

	.doc-content {
		font-size: 0.9rem;
		color: #94a3b8;
	}

	.doc-content p {
		margin-bottom: 0.5rem;
	}

	.doc-content code {
		background: rgba(255, 255, 255, 0.1);
		padding: 0.2rem 0.4rem;
		border-radius: 0.25rem;
		font-family: monospace;
		color: #60a5fa;
	}

	.payload-example {
		margin: 1rem 0;
	}

	.payload-example pre {
		background: rgba(0, 0, 0, 0.3);
		padding: 1rem;
		border-radius: 0.5rem;
		overflow-x: auto;
		font-size: 0.8rem;
		color: #e2e8f0;
	}

	.doc-note {
		font-style: italic;
		color: #64748b;
	}

	@media (max-width: 768px) {
		main {
			padding: 1rem;
		}

		h1 {
			font-size: 1.5rem;
		}

		.dashboard {
			grid-template-columns: 1fr;
		}

		.last-event-card {
			flex-direction: column;
			text-align: center;
		}
	}
</style>
