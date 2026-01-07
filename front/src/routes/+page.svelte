<script>
	import { onMount, onDestroy } from 'svelte';

	let devices = $state({});
	let ws = null;
	let connectionStatus = $state('disconnected');
	let filter = $state('');

	const deviceNames = {
		'esp32-01': 'Salle de classe A',
		'esp32-02': 'Salle de classe B',
		'esp32-03': 'Laboratoire',
		'esp32-04': 'Bibliothèque',
		'esp32-05': 'Cafétéria',
		'esp32-06': 'Hall d\'entrée',
		'esp32-07': 'Salle des profs'
	};

	function getDeviceName(deviceId) {
		return deviceNames[deviceId] || deviceId;
	}

	function isOnline(lastUpdate) {
		if (!lastUpdate) return false;
		const now = Date.now();
		const diff = now - lastUpdate;
		return diff < 120000;
	}

	function formatLastUpdate(timestamp) {
		if (!timestamp) return 'Jamais';
		const diff = Date.now() - timestamp;
		const seconds = Math.floor(diff / 1000);
		const minutes = Math.floor(seconds / 60);
		const hours = Math.floor(minutes / 60);

		if (hours > 0) return `il y a ${hours}h ${minutes % 60}min`;
		if (minutes > 0) return `il y a ${minutes}min`;
		return `il y a ${seconds}s`;
	}

	function getBatteryColor(level) {
		if (level >= 70) return '#4ade80';
		if (level >= 30) return '#fbbf24';
		return '#ef4444';
	}

	function getWeatherIcon(temp) {
		if (temp >= 30) return '🌡️';
		if (temp >= 20) return '☀️';
		if (temp >= 10) return '⛅';
		return '❄️';
	}

	let averageTemp = $derived(() => {
		const values = Object.values(devices);
		if (values.length === 0) return null;
		const sum = values.reduce((acc, d) => acc + (d.tempC ?? 0), 0);
		return (sum / values.length).toFixed(1);
	});

	let averageHum = $derived(() => {
		const values = Object.values(devices);
		if (values.length === 0) return null;
		const sum = values.reduce((acc, d) => acc + (d.humPct ?? 0), 0);
		return (sum / values.length).toFixed(1);
	});

	let filteredDevices = $derived(() => {
		const entries = Object.entries(devices);
		if (!filter) return entries;
		return entries.filter(([id, _]) => {
			const name = getDeviceName(id).toLowerCase();
			return name.includes(filter.toLowerCase()) || id.toLowerCase().includes(filter.toLowerCase());
		});
	});

	onMount(() => {
		connectWebSocket();

		const interval = setInterval(() => {
			devices = { ...devices };
		}, 10000);

		return () => clearInterval(interval);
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
			console.log('WebSocket connecté');
		};

		ws.onmessage = (event) => {
			try {
				const data = JSON.parse(event.data);
				console.log('Message reçu:', data);

				const deviceId = data.deviceId || data.topic?.split('/')[1] || 'unknown';

				devices[deviceId] = {
					...devices[deviceId],
					...data,
					deviceId,
					lastUpdate: Date.now()
				};
				devices = { ...devices };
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
</script>

<main>
	<header>
		<div class="header-left">
			<h1>🌤️ IoT Météo Dashboard</h1>
			<a href="/flipper" class="flipper-link">🎮 Flipper →</a>
		</div>
		<div class="connection-status" class:connected={connectionStatus === 'connected'} class:error={connectionStatus === 'error'}>
			<span class="status-dot"></span>
			{connectionStatus === 'connected' ? 'Connecté' : connectionStatus === 'connecting' ? 'Connexion...' : 'Déconnecté'}
		</div>
	</header>

	{#if Object.keys(devices).length > 0}
		<section class="stats">
			<div class="stat-card">
				<span class="stat-icon">🌡️</span>
				<div class="stat-info">
					<span class="stat-value">{averageTemp()}°C</span>
					<span class="stat-label">Température moyenne</span>
				</div>
			</div>
			<div class="stat-card">
				<span class="stat-icon">💧</span>
				<div class="stat-info">
					<span class="stat-value">{averageHum()}%</span>
					<span class="stat-label">Humidité moyenne</span>
				</div>
			</div>
			<div class="stat-card">
				<span class="stat-icon">📡</span>
				<div class="stat-info">
					<span class="stat-value">{Object.keys(devices).length}</span>
					<span class="stat-label">Stations actives</span>
				</div>
			</div>
		</section>

		<section class="filter-section">
			<input
				type="text"
				placeholder="🔍 Filtrer par lieu..."
				bind:value={filter}
				class="filter-input"
			/>
		</section>

		<section class="devices-grid">
			{#each filteredDevices() as [deviceId, device]}
				{@const online = isOnline(device.lastUpdate)}
				<article class="device-card" class:offline={!online}>
					<div class="card-header">
						<span class="device-icon">{getWeatherIcon(device.tempC)}</span>
						<div class="device-info">
							<h2>{getDeviceName(deviceId)}</h2>
							<span class="device-id">{deviceId}</span>
						</div>
						<span class="status-badge" class:online={online}>
							{online ? 'En ligne' : 'Hors ligne'}
						</span>
					</div>

					<div class="card-body">
						<div class="metric">
							<span class="metric-icon">🌡️</span>
							<div class="metric-info">
								<span class="metric-value">{device.tempC?.toFixed(1) ?? '--'}°C</span>
								<span class="metric-label">Température</span>
							</div>
						</div>

						<div class="metric">
							<span class="metric-icon">💧</span>
							<div class="metric-info">
								<span class="metric-value">{device.humPct?.toFixed(1) ?? '--'}%</span>
								<span class="metric-label">Humidité</span>
							</div>
						</div>

						<div class="metric">
							<span class="metric-icon">🔋</span>
							<div class="metric-info">
								<div class="battery-bar">
									<div
										class="battery-fill"
										style="width: {device.batteryPct ?? 0}%; background-color: {getBatteryColor(device.batteryPct ?? 0)}"
									></div>
								</div>
								<span class="metric-label">{device.batteryPct?.toFixed(0) ?? '--'}% Batterie</span>
							</div>
						</div>
					</div>

					<div class="card-footer">
						<span class="last-update">🕐 {formatLastUpdate(device.lastUpdate)}</span>
					</div>
				</article>
			{/each}
		</section>
	{:else}
		<section class="empty-state">
			<div class="empty-icon">📡</div>
			<h2>En attente de données...</h2>
			<p>Assurez-vous que le bridge est lancé et que les ESP32 publient des données.</p>
			<p class="hint">Exécutez <code>node server.js</code> dans le dossier bridge</p>
		</section>
	{/if}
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
		flex-wrap: wrap;
	}

	.flipper-link {
		color: #f59e0b;
		text-decoration: none;
		font-size: 0.9rem;
		padding: 0.5rem 1rem;
		background: rgba(245, 158, 11, 0.1);
		border: 1px solid rgba(245, 158, 11, 0.3);
		border-radius: 0.5rem;
		transition: all 0.2s;
	}

	.flipper-link:hover {
		background: rgba(245, 158, 11, 0.2);
		border-color: rgba(245, 158, 11, 0.5);
	}

	h1 {
		font-size: 2rem;
		font-weight: 700;
		background: linear-gradient(135deg, #fff 0%, #94a3b8 100%);
		-webkit-background-clip: text;
		-webkit-text-fill-color: transparent;
		background-clip: text;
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

	.connection-status.error .status-dot {
		background: #ef4444;
	}

	@keyframes pulse {
		0%, 100% { opacity: 1; }
		50% { opacity: 0.5; }
	}

	.stats {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: 1rem;
		margin-bottom: 2rem;
	}

	.stat-card {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1.5rem;
		background: rgba(255, 255, 255, 0.05);
		border-radius: 1rem;
		border: 1px solid rgba(255, 255, 255, 0.1);
		backdrop-filter: blur(10px);
	}

	.stat-icon {
		font-size: 2rem;
	}

	.stat-info {
		display: flex;
		flex-direction: column;
	}

	.stat-value {
		font-size: 1.5rem;
		font-weight: 700;
	}

	.stat-label {
		font-size: 0.75rem;
		color: #94a3b8;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.filter-section {
		margin-bottom: 2rem;
	}

	.filter-input {
		width: 100%;
		max-width: 400px;
		padding: 0.75rem 1rem;
		background: rgba(255, 255, 255, 0.1);
		border: 1px solid rgba(255, 255, 255, 0.2);
		border-radius: 0.5rem;
		color: #fff;
		font-size: 1rem;
		outline: none;
		transition: all 0.2s;
	}

	.filter-input:focus {
		border-color: #60a5fa;
		box-shadow: 0 0 0 3px rgba(96, 165, 250, 0.2);
	}

	.filter-input::placeholder {
		color: #94a3b8;
	}

	.devices-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
		gap: 1.5rem;
	}

	.device-card {
		background: rgba(255, 255, 255, 0.05);
		border-radius: 1rem;
		border: 1px solid rgba(255, 255, 255, 0.1);
		overflow: hidden;
		transition: all 0.3s;
		backdrop-filter: blur(10px);
	}

	.device-card:hover {
		transform: translateY(-4px);
		box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
		border-color: rgba(255, 255, 255, 0.2);
	}

	.device-card.offline {
		opacity: 0.6;
	}

	.card-header {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 1.25rem;
		background: rgba(255, 255, 255, 0.03);
		border-bottom: 1px solid rgba(255, 255, 255, 0.05);
	}

	.device-icon {
		font-size: 2.5rem;
	}

	.device-info {
		flex: 1;
	}

	.device-info h2 {
		font-size: 1.1rem;
		font-weight: 600;
		margin-bottom: 0.25rem;
	}

	.device-id {
		font-size: 0.75rem;
		color: #64748b;
		font-family: monospace;
	}

	.status-badge {
		padding: 0.25rem 0.75rem;
		background: rgba(239, 68, 68, 0.2);
		color: #ef4444;
		border-radius: 2rem;
		font-size: 0.75rem;
		font-weight: 600;
	}

	.status-badge.online {
		background: rgba(74, 222, 128, 0.2);
		color: #4ade80;
	}

	.card-body {
		padding: 1.25rem;
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.metric {
		display: flex;
		align-items: center;
		gap: 1rem;
	}

	.metric-icon {
		font-size: 1.5rem;
		width: 2.5rem;
		text-align: center;
	}

	.metric-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.metric-value {
		font-size: 1.25rem;
		font-weight: 700;
	}

	.metric-label {
		font-size: 0.75rem;
		color: #94a3b8;
	}

	.battery-bar {
		width: 100%;
		height: 8px;
		background: rgba(255, 255, 255, 0.1);
		border-radius: 4px;
		overflow: hidden;
	}

	.battery-fill {
		height: 100%;
		border-radius: 4px;
		transition: width 0.3s, background-color 0.3s;
	}

	.card-footer {
		padding: 1rem 1.25rem;
		background: rgba(255, 255, 255, 0.03);
		border-top: 1px solid rgba(255, 255, 255, 0.05);
	}

	.last-update {
		font-size: 0.8rem;
		color: #64748b;
	}

	.empty-state {
		text-align: center;
		padding: 4rem 2rem;
		background: rgba(255, 255, 255, 0.03);
		border-radius: 1rem;
		border: 1px dashed rgba(255, 255, 255, 0.2);
	}

	.empty-icon {
		font-size: 4rem;
		margin-bottom: 1rem;
		animation: bounce 2s infinite;
	}

	@keyframes bounce {
		0%, 100% { transform: translateY(0); }
		50% { transform: translateY(-10px); }
	}

	.empty-state h2 {
		margin-bottom: 0.5rem;
		color: #e2e8f0;
	}

	.empty-state p {
		color: #94a3b8;
		margin-bottom: 0.5rem;
	}

	.hint {
		margin-top: 1rem;
	}

	.hint code {
		background: rgba(255, 255, 255, 0.1);
		padding: 0.25rem 0.5rem;
		border-radius: 0.25rem;
		font-family: monospace;
	}

	@media (max-width: 640px) {
		main {
			padding: 1rem;
		}

		h1 {
			font-size: 1.5rem;
		}

		.stats {
			grid-template-columns: 1fr;
		}

		.devices-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
