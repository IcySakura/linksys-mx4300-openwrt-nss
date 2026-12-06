'use strict';
'require view';
'require dom';
'require fs';
'require ui';
'require poll';
'require form';
'require uci';

/* VPN -> IKEv2 VPN: tabbed Footstrap manager for strongSwan XFRM IKEv2,
   on-router ECDSA P-256 PKI, multi-platform profile downloads, PQC (ML-KEM),
   connection history with storage retention, and NSS Core 1 / EIP-197 offload. */

const CMD = '/usr/sbin/mx4300-ikev2';
const HISTORY_SHOWN = 15;

const CSS = `
.ikev2-shell { display: grid; gap: 16px; min-width: 0; }
.ikev2-pane { display: grid; gap: 16px; min-width: 0; }
.ikev2-pane.hidden { display: none; }
.ikev2-pane > .cbi-section,
.ikev2-cards > .cbi-section { margin-bottom: 0; }
.ikev2-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
.ikev2-tabs::-webkit-scrollbar { display: none; }
.ikev2-tabs > li { flex: 0 0 auto; white-space: nowrap; }
.ikev2-cards { display: flex; flex-wrap: wrap; gap: 16px; }
.ikev2-cards > .cbi-section { flex: 1 1 210px; min-width: 0; margin: 0; }
.ikev2-card small { display: block; color: var(--text-color-medium, #6b7280); overflow-wrap: anywhere; }
.ikev2-card strong { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 20px; line-height: 1.25; margin: 2px 0 4px; overflow-wrap: anywhere; }
.ikev2-card .btn { margin-top: 8px; }
.ikev2-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
.ikev2-head h3 { margin: 0; }
.ikev2-head small { color: var(--text-color-medium, #6b7280); }
.ikev2-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ikev2-row-actions { justify-content: flex-end; }
.ikev2-meta { display: block; font-size: 12px; color: var(--text-color-medium, #6b7280); overflow-wrap: anywhere; }
.ikev2-name { font-weight: 600; margin-right: 6px; }
.ikev2-table .td { vertical-align: middle; }
.ikev2-mono { font-family: monospace; font-size: 12px; overflow-wrap: anywhere; word-break: break-word; }
.ikev2-chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.ikev2-chips .label { font-size: 11px; }
.ikev2-tab-count { margin-left: 5px; font-size: 11px; opacity: .8; }
.ikev2-pass-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 10px 0 12px; }
.ikev2-pass-row code { padding: 4px 8px; border-radius: 4px; background: var(--background-color-medium, rgba(0, 0, 0, .06)); font-size: 13px; overflow-wrap: anywhere; }
.ikev2-more { margin-top: 8px; }
.ikev2-modal-body { max-height: 66vh; overflow-y: auto; -webkit-overflow-scrolling: touch; padding-right: 2px; }
.ikev2-modal-group { padding-top: 12px; margin-top: 12px; border-top: 1px solid var(--border-color-medium, rgba(0, 0, 0, .12)); }
.ikev2-modal-group:first-child { padding-top: 0; margin-top: 0; border-top: 0; }
.ikev2-modal-group h5 { margin: 0 0 2px; font-size: 14px; }
.ikev2-modal-hint { margin: 0 0 10px; font-size: 12px; color: var(--text-color-medium, #6b7280); }
.ikev2-modal-footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border-color-medium, rgba(0, 0, 0, .12)); }
.ikev2-dl-box { padding: 12px; border-radius: 6px; background: var(--background-color-medium, rgba(0, 0, 0, .04)); margin-bottom: 12px; }
.ikev2-dl-box p { margin: 0 0 10px; font-size: 13px; }
.ikev2-storage-bar { height: 6px; margin: 8px 0 6px; border-radius: 3px; overflow: hidden; background: var(--border-color-medium, rgba(0, 0, 0, .12)); }
.ikev2-storage-bar > i { display: block; height: 100%; background: var(--primary-color-high, #1976d2); transition: width .3s; }
.ikev2-storage-row { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px; }
.ikev2-copy-btn { margin-left: 6px; padding: 2px 8px; font-size: 12px; }

/* Tablet & Smartphone responsiveness */
@media screen and (max-width: 768px) {
	.ikev2-cards > .cbi-section { flex: 1 1 calc(50% - 8px); min-width: 180px; }
	.ikev2-modal-body { max-height: 62vh; }
}
@media screen and (max-width: 640px) {
	.ikev2-shell, .ikev2-pane { gap: 12px; }
	.ikev2-cards { gap: 12px; }
	.ikev2-cards > .cbi-section { flex: 1 1 100%; }
	.ikev2-card strong { font-size: 18px; }
	.ikev2-card .btn { width: 100%; min-height: 36px; }
	.ikev2-head { flex-direction: column; align-items: stretch; }
	.ikev2-head .ikev2-actions { justify-content: flex-start; }
	.ikev2-row-actions { justify-content: flex-start; }
	.ikev2-actions .btn { min-height: 34px; }
	.ikev2-storage-row { flex-direction: column; align-items: stretch; }
	.ikev2-dl-box .ikev2-actions .btn { flex: 1 1 100%; min-height: 38px; text-align: center; }
	.ikev2-modal-body .cbi-input-text,
	.ikev2-modal-body .cbi-input-select { width: 100%; max-width: 100%; box-sizing: border-box; }
	.ikev2-modal-footer { justify-content: stretch; }
	.ikev2-modal-footer .btn { flex: 1 1 auto; min-height: 38px; text-align: center; }
	.ikev2-copy-btn { margin-left: 0; margin-top: 4px; display: inline-block; }
}
`;

function api(args, raw) {
	return fs.exec(CMD, args).then(res => {
		if (res.code !== 0)
			throw new Error((res.stderr || '').replace(/^mx4300-ikev2:\s*/, '').trim() ||
				_('Command failed (%d)').format(res.code));
		if (raw)
			return res.stdout || '';
		try {
			return JSON.parse(res.stdout);
		}
		catch (e) {
			throw new Error(_('Invalid response from mx4300-ikev2'));
		}
	});
}

function badge(text, kind) {
	return E('span', { 'class': 'label ' + (kind || '') }, [ text ]);
}

function card(title, value, sub, extra) {
	return E('div', { 'class': 'cbi-section ikev2-card' }, [
		E('small', {}, [ title ]),
		E('strong', {}, Array.isArray(value) ? value : [ value ])
	].concat((sub || []).filter(Boolean).map(s => E('small', {}, [ s ])), extra || []));
}

function section(title, right, body) {
	return E('div', { 'class': 'cbi-section' }, [
		E('div', { 'class': 'ikev2-head' }, [
			E('h3', {}, [ title ]),
			right || ''
		])
	].concat(body));
}

function fmtBytes(b) {
	const units = [ 'B', 'KiB', 'MiB', 'GiB', 'TiB' ];
	let v = Number(b) || 0, i = 0;
	while (v >= 1024 && i < units.length - 1) {
		v /= 1024;
		i++;
	}
	return (i === 0) ? '%d %s'.format(v, units[i]) : '%.1f %s'.format(v, units[i]);
}

function fmtDuration(sec) {
	sec = Number(sec) || 0;
	if (sec <= 0)
		return '–';
	if (sec < 60)
		return _('%ds').format(sec);
	if (sec < 3600)
		return _('%dm %ds').format(Math.floor(sec / 60), sec % 60);
	return _('%dh %dm').format(Math.floor(sec / 3600), Math.floor((sec % 3600) / 60));
}

function fmtDate(ts) {
	if (!ts)
		return '–';
	const d = (typeof(ts) === 'number') ? new Date(ts * 1000) : new Date(ts);
	return isNaN(d.getTime()) ? String(ts) : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

function fmtCertDate(str) {
	if (!str)
		return '–';
	const d = new Date(str);
	return isNaN(d.getTime()) ? str : d.toLocaleDateString([], { dateStyle: 'medium' });
}

function ago(ts) {
	if (!ts)
		return '';
	const s = Math.max(0, Math.floor(Date.now() / 1000 - ts));
	if (s < 60)
		return _('just now');
	if (s < 3600)
		return _('%d min ago').format(Math.floor(s / 60));
	if (s < 86400)
		return _('%d h ago').format(Math.floor(s / 3600));
	if (s < 172800)
		return _('yesterday');
	return _('%d d ago').format(Math.floor(s / 86400));
}

function fmtRetention(days) {
	days = Number(days) || 0;
	if (days <= 0)
		return _('Unlimited');
	if (days === 7)
		return _('1 week');
	if (days === 30)
		return _('30 days');
	if (days === 90)
		return _('90 days');
	if (days === 180)
		return _('6 months');
	if (days === 365)
		return _('1 year');
	return _('%d days').format(days);
}

function fmtPqc(pqc) {
	const mode = (pqc && pqc.mode) || 'off';
	if (mode === 'strict')
		return _('Strict Hybrid (ML-KEM-768)');
	if (mode === 'hybrid')
		return _('Hybrid (ML-KEM-768 + fallback)');
	return _('Off (Classical ECP-256)');
}

function triggerDownload(content, filename, mime, isBase64) {
	let blob;
	if (isBase64) {
		const bin = atob(content.replace(/\s+/g, ''));
		const arr = new Uint8Array(bin.length);
		for (let i = 0; i < bin.length; i++)
			arr[i] = bin.charCodeAt(i);
		blob = new Blob([ arr ], { type: mime });
	}
	else {
		blob = new Blob([ content ], { type: mime });
	}
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	window.setTimeout(() => {
		document.body.removeChild(a);
		URL.revokeObjectURL(url);
	}, 1500);
}

function copyText(text) {
	if (navigator.clipboard && navigator.clipboard.writeText)
		return navigator.clipboard.writeText(text);
	const ta = document.createElement('textarea');
	ta.value = text;
	ta.style.position = 'fixed';
	ta.style.opacity = '0';
	document.body.appendChild(ta);
	ta.select();
	document.execCommand('copy');
	document.body.removeChild(ta);
	return Promise.resolve();
}

function detectPlatform() {
	const ua = navigator.userAgent || '';
	if (/iPhone|iPad|iPod|Macintosh|Mac OS X/i.test(ua))
		return 'apple';
	if (/Android/i.test(ua))
		return 'android';
	if (/Windows/i.test(ua))
		return 'windows';
	return 'linux';
}

return view.extend({
	load() {
		return Promise.all([
			api([ 'status' ]).catch(e => ({ error: e.message })),
			uci.load('mx4300-ikev2')
		]);
	},

	refresh() {
		return api([ 'status' ]).then(st => {
			this.status = st;
			this.renderAll();
		}).catch(() => {});
	},

	setTab(tab) {
		this.activeTab = tab;
		if (this.tabBar) {
			this.tabBar.querySelectorAll('li[data-tab]').forEach(li => {
				const active = li.getAttribute('data-tab') === tab;
				li.classList.toggle('cbi-tab', active);
				li.classList.toggle('cbi-tab-disabled', !active);
			});
		}
		Object.keys(this.panes || {}).forEach(k => {
			this.panes[k].classList.toggle('hidden', k !== tab);
		});
		const footer = document.querySelector('.cbi-page-actions');
		if (footer)
			footer.style.display = (tab === 'settings') ? '' : 'none';
	},

	handleInitPki() {
		const st = this.status || {};
		const hostInput = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'value': st.hostname || '',
			'placeholder': 'vpn.example.com'
		});
		const cnInput = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'value': st.ca_cn || 'Home VPN CA',
			'placeholder': 'Home VPN CA'
		});

		ui.showModal(_('Initialize On-Router Certificate Authority'), [
			E('p', {}, _('Creates a private ECDSA P-256 Certificate Authority on this router (preserved across firmware upgrades) and issues the server certificate.')),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Server hostname')),
				E('div', { 'class': 'cbi-value-field' }, [
					hostInput,
					E('div', { 'class': 'cbi-value-description' }, _('Public DDNS hostname or IP that clients connect to.'))
				])
			]),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('CA Common Name')),
				E('div', { 'class': 'cbi-value-field' }, [ cnInput ])
			]),
			E('div', { 'class': 'ikev2-modal-footer' }, [
				E('button', { 'class': 'btn', 'click': ui.hideModal }, _('Cancel')),
				E('button', {
					'class': 'btn cbi-button-action important',
					'click': ui.createHandlerFn(this, () => {
						const host = hostInput.value.trim();
						const cn = cnInput.value.trim() || 'Home VPN CA';
						if (!host) {
							ui.addNotification(null, E('p', {}, _('Please enter a server hostname.')), 'warning');
							return;
						}
						ui.hideModal();
						return api([ 'init-pki', host, cn ]).then(() => {
							ui.addNotification(null, E('p', {}, _('Certificate Authority initialized.')), 'info');
							uci.unload('mx4300-ikev2');
							return uci.load('mx4300-ikev2').then(() => this.refresh());
						}).catch(e => {
							ui.addNotification(null, E('p', {}, e.message), 'danger');
						});
					})
				}, _('Initialize CA'))
			])
		]);
	},

	handleAddDevice() {
		const nameInput = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'placeholder': 'iphone, macbook, pixel, thinkpad…'
		});
		const noteInput = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'placeholder': _('Optional note (e.g. owner or model)')
		});

		ui.showModal(_('Add VPN Device Profile'), [
			E('p', {}, _('Issues a unique ECDSA P-256 certificate for this device. Immediately afterwards, click Download to get profiles for Apple, Android, Windows, or Linux.')),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Device name')),
				E('div', { 'class': 'cbi-value-field' }, [
					nameInput,
					E('div', { 'class': 'cbi-value-description' }, _('Letters, digits, ".", "_" or "-" (max 32 chars).'))
				])
			]),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Note')),
				E('div', { 'class': 'cbi-value-field' }, [ noteInput ])
			]),
			E('div', { 'class': 'ikev2-modal-footer' }, [
				E('button', { 'class': 'btn', 'click': ui.hideModal }, _('Cancel')),
				E('button', {
					'class': 'btn cbi-button-action important',
					'click': ui.createHandlerFn(this, () => {
						const name = nameInput.value.trim();
						const note = noteInput.value.trim();
						if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/.test(name)) {
							ui.addNotification(null, E('p', {}, _('Invalid device name. Use letters, digits, ".", "_" or "-".')), 'warning');
							return;
						}
						ui.hideModal();
						return api([ 'issue', name, note ]).then(() => {
							ui.addNotification(null, E('p', {}, _('Issued profile "%s".').format(name)), 'info');
							return this.refresh();
						}).catch(e => {
							ui.addNotification(null, E('p', {}, e.message), 'danger');
						});
					})
				}, _('Issue Profile'))
			])
		]);
	},

	handleDownload(name, kind) {
		const args = (kind === 'ca') ? [ 'export', 'ca' ] : [ 'export', name, kind ];
		return api(args, true).then(out => {
			if (kind === 'ca')
				triggerDownload(out, 'home-ca.pem', 'application/x-pem-file', false);
			else if (kind === 'p12')
				triggerDownload(out, '%s.p12'.format(name), 'application/x-pkcs12', true);
			else
				triggerDownload(out, '%s-%s.mobileconfig'.format(name, kind), 'application/x-apple-aspen-config', false);
		}).catch(e => {
			ui.addNotification(null, E('p', {}, e.message), 'danger');
		});
	},

	handleDownloadModal(profile) {
		const st = this.status || {};
		const allowSplit = (profile.mode || 'both') !== 'full';
		const allowFull = (profile.mode || 'both') !== 'split';
		const passEl = E('code', {}, '••••••••••••••••••••');
		let revealed = false, cachedPass = null;
		let activeOs = detectPlatform();

		const copyBtn = (label, value) => E('button', {
			'class': 'btn cbi-button cbi-button-neutral ikev2-copy-btn',
			'click': () => copyText(value).then(() => {
				ui.addNotification(null, E('p', {}, _('%s copied.').format(label)), 'info');
			})
		}, _('Copy'));

		const makeCredsTable = () => {
			const rows = [
				E('tr', { 'class': 'tr' }, [
					E('td', { 'class': 'td left', 'width': '34%' }, _('Server / Remote ID')),
					E('td', { 'class': 'td left ikev2-mono' }, [
						st.hostname || '–',
						st.hostname ? copyBtn(_('Server address'), st.hostname) : ''
					])
				])
			];
			if (allowSplit) {
				const sid = '%s@vpn.home'.format(profile.name);
				rows.push(E('tr', { 'class': 'tr' }, [
					E('td', { 'class': 'td left' }, _('Split Local ID')),
					E('td', { 'class': 'td left ikev2-mono' }, [ sid, copyBtn(_('Split Local ID'), sid) ])
				]));
			}
			if (allowFull) {
				const fid = '%s@full.vpn.home'.format(profile.name);
				rows.push(E('tr', { 'class': 'tr' }, [
					E('td', { 'class': 'td left' }, _('Full Local ID')),
					E('td', { 'class': 'td left ikev2-mono' }, [ fid, copyBtn(_('Full Local ID'), fid) ])
				]));
			}
			return E('table', { 'class': 'table' }, rows);
		};

		const makeP12Section = (hintText) => E('div', {}, [
			E('div', { 'class': 'ikev2-dl-box' }, [
				E('p', {}, hintText),
				E('div', { 'class': 'ikev2-actions' }, [
					E('button', {
						'class': 'btn cbi-button cbi-button-action',
						'click': ui.createHandlerFn(this, 'handleDownload', profile.name, 'p12')
					}, _('Download %s.p12').format(profile.name)),
					E('button', {
						'class': 'btn cbi-button cbi-button-neutral',
						'click': ui.createHandlerFn(this, 'handleDownload', null, 'ca')
					}, _('Download CA (.pem)'))
				])
			]),
			E('div', { 'class': 'ikev2-pass-row' }, [
				E('strong', {}, _('PKCS#12 passphrase:')),
				passEl,
				E('button', {
					'class': 'btn cbi-button cbi-button-neutral',
					'click': ui.createHandlerFn(this, () => {
						if (revealed) {
							revealed = false;
							passEl.textContent = '••••••••••••••••••••';
							return;
						}
						const p = cachedPass ? Promise.resolve(cachedPass) : api([ 'export', profile.name, 'pass' ], true).then(s => s.trim());
						return p.then(val => {
							cachedPass = val;
							revealed = true;
							passEl.textContent = val;
						}).catch(e => ui.addNotification(null, E('p', {}, e.message), 'danger'));
					})
				}, _('Show / Hide')),
				E('button', {
					'class': 'btn cbi-button cbi-button-neutral',
					'click': ui.createHandlerFn(this, () => {
						const p = cachedPass ? Promise.resolve(cachedPass) : api([ 'export', profile.name, 'pass' ], true).then(s => s.trim());
						return p.then(val => {
							cachedPass = val;
							return copyText(val);
						}).then(() => {
							ui.addNotification(null, E('p', {}, _('Passphrase copied to clipboard.')), 'info');
						}).catch(e => ui.addNotification(null, E('p', {}, e.message), 'danger'));
					})
				}, _('Copy'))
			]),
			makeCredsTable()
		]);

		const odDesc = (profile.ondemand === 'off')
			? _('Manual toggle')
			: (profile.ondemand === 'always')
				? _('Always auto-connect')
				: (profile.ondemand === 'custom')
					? _('Disconnect on: %s').format(profile.custom_ssids || '–')
					: (st.home_ssid ? _('Disconnect on home Wi-Fi "%s"').format(st.home_ssid) : _('Auto-connect on all networks'));

		const applePane = E('div', {}, [
			E('div', { 'class': 'ikev2-dl-box' }, [
				E('p', {}, _('Apple configuration profiles (.mobileconfig) bundle the CA, client certificate, passphrase, and IKEv2 settings automatically. Open this page in Safari on your iPhone, iPad, or Mac, download a profile, then install it in Settings → VPN & Device Management.')),
				!st.hostname ? E('p', { 'class': 'alert-message warning' }, _('Configure a Server Hostname in Settings before exporting Apple profiles.')) : '',
				E('div', { 'class': 'ikev2-actions' }, [
					allowSplit ? E('button', {
						'class': 'btn cbi-button cbi-button-action',
						'disabled': st.hostname ? null : true,
						'click': ui.createHandlerFn(this, 'handleDownload', profile.name, 'split')
					}, _('Download Split (.mobileconfig)')) : '',
					allowFull ? E('button', {
						'class': 'btn cbi-button cbi-button-neutral',
						'disabled': st.hostname ? null : true,
						'click': ui.createHandlerFn(this, 'handleDownload', profile.name, 'full')
					}, _('Download Full (.mobileconfig)')) : ''
				])
			]),
			E('table', { 'class': 'table' }, [
				E('tr', { 'class': 'tr' }, [
					E('td', { 'class': 'td left', 'width': '34%' }, _('Display name')),
					E('td', { 'class': 'td left' }, profile.display_name || 'Home VPN')
				]),
				E('tr', { 'class': 'tr' }, [
					E('td', { 'class': 'td left' }, _('Split On-Demand')),
					E('td', { 'class': 'td left' }, odDesc)
				]),
				E('tr', { 'class': 'tr' }, [
					E('td', { 'class': 'td left' }, _('Post-Quantum (ML-KEM)')),
					E('td', { 'class': 'td left' }, fmtPqc(st.pqc))
				])
			])
		]);

		const bodyContainer = E('div', { 'style': 'margin-top:12px' });
		const renderOsBody = () => {
			if (activeOs === 'apple') {
				dom.content(bodyContainer, applePane);
			}
			else if (activeOs === 'android') {
				dom.content(bodyContainer, makeP12Section(
					_('Install the open-source strongSwan VPN Client app (Google Play / F-Droid). Import the .p12 bundle as your user certificate and the CA (.pem) as CA certificate, select "IKEv2 Certificate", and enter the Server Address & Local ID below.')));
			}
			else if (activeOs === 'windows') {
				dom.content(bodyContainer, makeP12Section(
					_('Import home-ca.pem into Local Computer → Trusted Root Certification Authorities and %s.p12 into Local Computer → Personal, then add an IKEv2 VPN connection in Windows Settings using Machine Certificates and the Server Address below.').format(profile.name)));
			}
			else {
				dom.content(bodyContainer, makeP12Section(
					_('For NetworkManager (network-manager-strongswan) or swanctl, import %s.p12 as the client identity and home-ca.pem as the CA certificate, then configure the Server Address and Local ID below.').format(profile.name)));
			}
		};

		const platforms = [
			[ 'apple', _('Apple') ],
			[ 'android', _('Android') ],
			[ 'windows', _('Windows') ],
			[ 'linux', _('Linux') ]
		];

		const osTabs = E('ul', { 'class': 'cbi-tabmenu ikev2-tabs' }, platforms.map(([ id, label ]) =>
			E('li', {
				'class': (id === activeOs) ? 'cbi-tab' : 'cbi-tab-disabled',
				'data-os': id
			}, [
				E('a', {
					'href': '#',
					'click': ev => {
						ev.preventDefault();
						activeOs = id;
						osTabs.querySelectorAll('li[data-os]').forEach(li => {
							const sel = li.getAttribute('data-os') === id;
							li.classList.toggle('cbi-tab', sel);
							li.classList.toggle('cbi-tab-disabled', !sel);
						});
						renderOsBody();
					}
				}, label)
			])
		));

		renderOsBody();

		ui.showModal(_('Download & Setup: %s').format(profile.name), [
			osTabs,
			E('div', { 'class': 'ikev2-modal-body' }, [ bodyContainer ]),
			E('div', { 'class': 'ikev2-modal-footer' }, [
				E('button', { 'class': 'btn', 'click': ui.hideModal }, _('Close'))
			])
		]);
	},

	handleDisconnect(name) {
		return api([ 'disconnect', name ]).then(() => {
			ui.addNotification(null, E('p', {}, _('Disconnected "%s".').format(name)), 'info');
			return this.refresh();
		}).catch(e => ui.addNotification(null, E('p', {}, e.message), 'danger'));
	},

	handleRevoke(name) {
		ui.showModal(_('Revoke %s?').format(name), [
			E('p', {}, _('Revoking adds this certificate to the router\'s CRL and immediately disconnects any active session. The device will no longer be able to connect unless you issue a new profile.')),
			E('div', { 'class': 'ikev2-modal-footer' }, [
				E('button', { 'class': 'btn', 'click': ui.hideModal }, _('Cancel')),
				E('button', {
					'class': 'btn cbi-button-negative important',
					'click': ui.createHandlerFn(this, () => {
						ui.hideModal();
						return api([ 'revoke', name ]).then(() => {
							ui.addNotification(null, E('p', {}, _('Revoked "%s".').format(name)), 'info');
							return this.refresh();
						}).catch(e => ui.addNotification(null, E('p', {}, e.message), 'danger'));
					})
				}, _('Revoke'))
			])
		]);
	},

	handleDelete(name) {
		ui.showModal(_('Delete %s?').format(name), [
			E('p', {}, _('Removes the profile files and stats for "%s". If still active, its certificate is revoked in the CRL first.').format(name)),
			E('div', { 'class': 'ikev2-modal-footer' }, [
				E('button', { 'class': 'btn', 'click': ui.hideModal }, _('Cancel')),
				E('button', {
					'class': 'btn cbi-button-negative important',
					'click': ui.createHandlerFn(this, () => {
						ui.hideModal();
						return api([ 'delete', name ]).then(() => {
							ui.addNotification(null, E('p', {}, _('Deleted "%s".').format(name)), 'info');
							return this.refresh();
						}).catch(e => ui.addNotification(null, E('p', {}, e.message), 'danger'));
					})
				}, _('Delete'))
			])
		]);
	},

	handleToggleHw(nextVal) {
		return api([ 'hw-offload', String(nextVal) ]).then(() => {
			ui.addNotification(null, E('p', {}, nextVal
				? _('NSS Core 1 / EIP-197 hardware IPsec offload enabled. Reconnect clients to move existing tunnels onto Core 1.')
				: _('NSS Core 1 halted. IPsec now runs on native ARMv8 AES-CE.')), 'info');
			uci.unload('mx4300-ikev2');
			return uci.load('mx4300-ikev2').then(() => this.refresh());
		}).catch(e => ui.addNotification(null, E('p', {}, e.message), 'danger'));
	},

	handleReissueClient(name) {
		ui.showModal(_('Reissue certificate for %s?').format(name), [
			E('p', {}, _('Generates a new ECDSA P-256 key and certificate for "%s", revokes the old certificate in the CRL, and disconnects any active session. Your note, static IP, mode, and On-Demand settings are preserved.').format(name)),
			E('p', {}, E('strong', {}, _('You will need to re-download and install the new profile on the device.'))),
			E('div', { 'class': 'ikev2-modal-footer' }, [
				E('button', { 'class': 'btn', 'click': ui.hideModal }, _('Cancel')),
				E('button', {
					'class': 'btn cbi-button-action important',
					'click': ui.createHandlerFn(this, () => {
						ui.hideModal();
						return api([ 'reissue', name ]).then(() => {
							ui.addNotification(null, E('p', {}, _('Reissued certificate for "%s". Re-download the profile to install it on the device.').format(name)), 'info');
							return this.refresh();
						}).catch(e => ui.addNotification(null, E('p', {}, e.message), 'danger'));
					})
				}, _('Reissue Certificate'))
			])
		]);
	},

	handleEditModal(profile) {
		const st = this.status || {};
		const nameInput = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'value': profile.name
		});
		const noteInput = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'value': profile.note || '',
			'placeholder': _('e.g. Owner, device model, or purpose')
		});
		const modeSelect = E('select', { 'class': 'cbi-input-select' }, [
			E('option', { 'value': 'both', 'selected': (profile.mode || 'both') === 'both' ? '' : null }, _('Split & Full (default)')),
			E('option', { 'value': 'split', 'selected': profile.mode === 'split' ? '' : null }, _('Split tunnel only (home networks only)')),
			E('option', { 'value': 'full', 'selected': profile.mode === 'full' ? '' : null }, _('Full tunnel only (all traffic)'))
		]);
		const ip4Input = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'value': profile.static_ip4 || '',
			'placeholder': _('Automatic (from dynamic pool)')
		});
		const ip6Input = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'value': profile.static_ip6 || '',
			'placeholder': _('Automatic (from dynamic pool)')
		});
		const dispInput = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'value': profile.display_name || '',
			'placeholder': 'Home VPN'
		});
		const homeLabel = st.home_ssid
			? _('Default (disconnect on home Wi-Fi "%s")').format(st.home_ssid)
			: _('Default (follow global Home Wi-Fi SSID)');
		const odSelect = E('select', { 'class': 'cbi-input-select' }, [
			E('option', { 'value': 'default', 'selected': (profile.ondemand || 'default') === 'default' ? '' : null }, homeLabel),
			E('option', { 'value': 'custom', 'selected': profile.ondemand === 'custom' ? '' : null }, _('Custom Wi-Fi exclusions')),
			E('option', { 'value': 'always', 'selected': profile.ondemand === 'always' ? '' : null }, _('Always auto-connect (all networks)')),
			E('option', { 'value': 'off', 'selected': profile.ondemand === 'off' ? '' : null }, _('Off (manual toggle only)'))
		]);
		const ssidsInput = E('input', {
			'type': 'text',
			'class': 'cbi-input-text',
			'value': profile.custom_ssids || st.home_ssid || '',
			'placeholder': _('e.g. HomeWiFi, WorkWiFi')
		});
		const ssidsRow = E('div', {
			'class': 'cbi-value',
			'style': profile.ondemand === 'custom' ? '' : 'display:none'
		}, [
			E('label', { 'class': 'cbi-value-title' }, _('Excluded Wi-Fi SSIDs')),
			E('div', { 'class': 'cbi-value-field' }, [
				ssidsInput,
				E('div', { 'class': 'cbi-value-description' }, _('Comma-separated Wi-Fi names where Split On-Demand automatically disconnects.'))
			])
		]);
		odSelect.addEventListener('change', () => {
			ssidsRow.style.display = (odSelect.value === 'custom') ? '' : 'none';
		});

		const routerFields = [
			E('h5', {}, _('General & Access')),
			E('p', { 'class': 'ikev2-modal-hint' }, _('Note, mode, and static IPs apply on the router immediately. Changing the device name rotates the certificate and requires re-downloading the profile.')),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Device name')),
				E('div', { 'class': 'cbi-value-field' }, [
					nameInput,
					E('div', { 'class': 'cbi-value-description' }, _('Renaming revokes the old certificate, preserves settings & history, and issues a new certificate under the new name.'))
				])
			]),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Note')),
				E('div', { 'class': 'cbi-value-field' }, [ noteInput ])
			]),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Allowed tunnel modes')),
				E('div', { 'class': 'cbi-value-field' }, [
					modeSelect,
					E('div', { 'class': 'cbi-value-description' }, _('Restricting a mode blocks it on the server and hides it in the Download dialog.'))
				])
			]),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Static VPN IPv4')),
				E('div', { 'class': 'cbi-value-field' }, [
					ip4Input,
					E('div', { 'class': 'cbi-value-description' }, _('Optional fixed IP for direct P2P/SSH (e.g. 10.10.2.2–10.10.2.9, outside dynamic pool %s).').format(st.pool_v4 || '10.10.2.10-10.10.2.250'))
				])
			])
		];

		if (st.pool_v6) {
			routerFields.push(E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Static VPN IPv6')),
				E('div', { 'class': 'cbi-value-field' }, [
					ip6Input,
					E('div', { 'class': 'cbi-value-description' }, _('Optional fixed IPv6 outside dynamic pool %s.').format(st.pool_v6))
				])
			]));
		}

		const appleFields = [
			E('h5', {}, _('Apple Profile & On-Demand')),
			E('p', { 'class': 'ikev2-modal-hint' }, _('Embedded in exported Apple .mobileconfig files — re-download on your Apple device after changing these.')),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('VPN display name')),
				E('div', { 'class': 'cbi-value-field' }, [
					dispInput,
					E('div', { 'class': 'cbi-value-description' }, _('Shown in iOS/macOS VPN Settings as "<Name> (Split)" / "<Name> (Full)".'))
				])
			]),
			E('div', { 'class': 'cbi-value' }, [
				E('label', { 'class': 'cbi-value-title' }, _('Split On-Demand')),
				E('div', { 'class': 'cbi-value-field' }, [ odSelect ])
			]),
			ssidsRow
		];

		const certFields = [
			E('h5', {}, _('Certificate & Lifecycle')),
			E('p', { 'class': 'ikev2-modal-hint' }, _('Valid until %s · Serial %s').format(fmtCertDate(profile.expiry), profile.serial || '–')),
			E('div', { 'class': 'ikev2-actions' }, [
				E('button', {
					'class': 'btn cbi-button cbi-button-neutral',
					'click': () => {
						ui.hideModal();
						this.handleReissueClient(profile.name);
					}
				}, _('Reissue Certificate')),
				E('button', {
					'class': 'btn cbi-button cbi-button-negative',
					'click': () => {
						ui.hideModal();
						this.handleRevoke(profile.name);
					}
				}, _('Revoke Profile'))
			])
		];

		ui.showModal(_('Edit Profile: %s').format(profile.name), [
			E('div', { 'class': 'ikev2-modal-body' }, [
				E('div', { 'class': 'ikev2-modal-group' }, routerFields),
				E('div', { 'class': 'ikev2-modal-group' }, appleFields),
				E('div', { 'class': 'ikev2-modal-group' }, certFields)
			]),
			E('div', { 'class': 'ikev2-modal-footer' }, [
				E('button', { 'class': 'btn', 'click': ui.hideModal }, _('Cancel')),
				E('button', {
					'class': 'btn cbi-button-action important',
					'click': ui.createHandlerFn(this, () => {
						const newName = nameInput.value.trim();
						const ip4 = ip4Input.value.trim();
						const ip6 = ip6Input.value.trim();
						if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/.test(newName)) {
							ui.addNotification(null, E('p', {}, _('Invalid device name. Use letters, digits, ".", "_" or "-".')), 'warning');
							return;
						}
						if (ip4 && !/^(\d{1,3}\.){3}\d{1,3}$/.test(ip4)) {
							ui.addNotification(null, E('p', {}, _('Invalid IPv4 address: %s').format(ip4)), 'warning');
							return;
						}
						if (ip6 && !/^[0-9a-fA-F:]+$/.test(ip6)) {
							ui.addNotification(null, E('p', {}, _('Invalid IPv6 address: %s').format(ip6)), 'warning');
							return;
						}
						const renamed = (newName !== profile.name);
						const editArgs = (target) => [
							'edit', target,
							'note=' + noteInput.value.trim(),
							'mode=' + modeSelect.value,
							'static_ip4=' + ip4,
							'static_ip6=' + ip6,
							'display_name=' + dispInput.value.trim(),
							'ondemand=' + odSelect.value,
							'custom_ssids=' + (odSelect.value === 'custom' ? ssidsInput.value.trim() : '')
						];
						ui.hideModal();
						const chain = renamed
							? api([ 'rename', profile.name, newName ]).then(() => api(editArgs(newName)))
							: api(editArgs(profile.name));
						return chain.then(res => {
							const msg = renamed
								? _('Renamed "%s" to "%s" and rotated certificate. Re-download the profile to install it on the device.').format(profile.name, newName)
								: (res.needs_redownload
									? _('Saved "%s". Re-download the Apple .mobileconfig to apply On-Demand or display name changes.').format(newName)
									: (res.applied
										? _('Saved "%s" and applied to server (reconnect if currently online).').format(newName)
										: _('Saved "%s".').format(newName)));
							ui.addNotification(null, E('p', {}, msg), 'info');
							return this.refresh();
						}).catch(e => ui.addNotification(null, E('p', {}, e.message), 'danger'));
					})
				}, _('Save Changes'))
			])
		]);
	},

	handleReissueServer() {
		const host = (this.status || {}).hostname || '';
		ui.showModal(_('Reissue server certificate?'), [
			E('p', {}, _('Generates a new ECDSA P-256 server certificate for "%s" signed by the current CA. Existing client profiles keep trusting the CA and do not need to be reinstalled unless the hostname changed.').format(host || _('unset'))),
			E('div', { 'class': 'ikev2-modal-footer' }, [
				E('button', { 'class': 'btn', 'click': ui.hideModal }, _('Cancel')),
				E('button', {
					'class': 'btn cbi-button-action important',
					'click': ui.createHandlerFn(this, () => {
						ui.hideModal();
						return api([ 'reissue-server' ]).then(() => {
							ui.addNotification(null, E('p', {}, _('Server certificate reissued.')), 'info');
							return this.refresh();
						}).catch(e => ui.addNotification(null, E('p', {}, e.message), 'danger'));
					})
				}, _('Reissue'))
			])
		]);
	},

	handleClearHistory() {
		ui.showModal(_('Clear connection history?'), [
			E('p', {}, _('Deletes all recorded connect/disconnect log entries from router flash. Per-profile cumulative traffic totals are kept.')),
			E('div', { 'class': 'ikev2-modal-footer' }, [
				E('button', { 'class': 'btn', 'click': ui.hideModal }, _('Cancel')),
				E('button', {
					'class': 'btn cbi-button-negative important',
					'click': ui.createHandlerFn(this, () => {
						ui.hideModal();
						return api([ 'clear-history' ]).then(() => this.refresh()).catch(e => {
							ui.addNotification(null, E('p', {}, e.message), 'danger');
						});
					})
				}, _('Clear History'))
			])
		]);
	},

	renderBanner(st) {
		const pki = st.pki || {};
		if (!pki.ca_present) {
			return E('div', { 'class': 'alert-message notice' }, [
				E('h4', {}, pki.server_cert_present
					? _('External PKI detected')
					: _('Certificate Authority not initialized')),
				E('p', {}, pki.server_cert_present
					? _('Server certificates are already installed in /etc/swanctl, but the CA private key is not stored in /etc/swanctl/pki/ca/. Initialize a new on-router CA (or copy your existing CA key and cert there) to issue and revoke client profiles from LuCI.')
					: _('Initialize a private ECDSA P-256 Certificate Authority on this router to start issuing device profiles directly from LuCI. All keys and profiles are preserved across firmware upgrades.')),
				E('button', {
					'class': 'btn cbi-button cbi-button-action',
					'click': ui.createHandlerFn(this, 'handleInitPki')
				}, _('Initialize CA'))
			]);
		}
		if (!st.enabled) {
			return E('div', { 'class': 'alert-message warning' }, [
				E('p', {}, _('IKEv2 VPN management is currently disabled. Open the Settings tab to configure your server hostname and enable the server.'))
			]);
		}
		return '';
	},

	renderCards(st) {
		const profiles = st.profiles || [];
		const activeCount = profiles.filter(p => p.status === 'active').length;
		const revokedCount = profiles.filter(p => p.status === 'revoked').length;
		const onlineCount = profiles.filter(p => p.connected).length;
		const pki = st.pki || {};
		const hw = st.hw || {};
		const pqc = st.pqc || {};
		const tr = st.traffic || {};

		const svcCard = card(
			_('IKEv2 Service'),
			[
				st.service_running ? _('Running') : _('Stopped'),
				badge(st.service_running ? _('%d active').format(st.active_sas || 0) : _('offline'),
					st.service_running ? (st.active_sas ? 'success' : 'notice') : '')
			],
			[
				st.hostname ? st.hostname : _('No hostname configured'),
				pki.server_expiry ? _('Server cert valid until %s').format(fmtCertDate(pki.server_expiry)) : null
			]
		);

		const profCard = card(
			_('Client Profiles'),
			[
				_('%d active').format(activeCount),
				onlineCount ? badge(_('%d online').format(onlineCount), 'success') : ''
			],
			[
				revokedCount ? _('%d revoked').format(revokedCount) : _('None revoked'),
				pki.ca_present ? _('CA valid until %s').format(fmtCertDate(pki.ca_expiry)) : _('On-router CA not initialized')
			]
		);

		const hwExtra = hw.supported ? [
			E('button', {
				'class': 'btn cbi-button ' + (hw.active ? 'cbi-button-neutral' : 'cbi-button-action'),
				'click': ui.createHandlerFn(this, 'handleToggleHw', hw.active ? 0 : 1)
			}, hw.active ? _('Switch to CPU (AES-CE)') : _('Enable Core 1 Offload'))
		] : [];

		const hwCard = card(
			_('Crypto Engine'),
			[
				hw.active ? _('NSS Core 1') : _('ARMv8 AES-CE'),
				badge(hw.active ? _('EIP-197') : _('CPU'), hw.active ? 'success' : 'notice'),
				(pqc.mode && pqc.mode !== 'off') ? badge(_('PQC'), 'notice') : ''
			],
			hw.active ? [
				_('Offloaded SAs: %d · RX %d / TX %d pkts').format(hw.ipsec_sas || 0, hw.ipsec_rx_pkts || 0, hw.ipsec_tx_pkts || 0),
				(hw.ipsec_drop || hw.ipsec_except)
					? _('Exceptions: %d · Drops: %d').format(hw.ipsec_except || 0, hw.ipsec_drop || 0)
					: _('EIP-197 %s · IPsec %s').format(hw.crypto_state || 'ok', hw.ipsec_state || 'ok')
			] : [
				hw.supported ? _('Core 1 halted (hardware AES-CE active)') : _('Kernel ARMv8 hardware AES-CE'),
				_('MTU %d · %s').format(st.mtu || 1360, st.client_to_client ? _('P2P enabled') : _('Client isolation'))
			],
			hwExtra
		);

		const trafficCard = card(
			_('Traffic'),
			[ '↓ %s · ↑ %s'.format(fmtBytes(tr.total_tx || 0), fmtBytes(tr.total_rx || 0)) ],
			[
				(tr.live_rx || tr.live_tx)
					? _('Active now: ↓ %s · ↑ %s').format(fmtBytes(tr.live_tx || 0), fmtBytes(tr.live_rx || 0))
					: _('No active traffic'),
				_('↓ sent to clients · ↑ received from clients')
			]
		);

		return E('div', { 'class': 'ikev2-cards' }, [ svcCard, profCard, hwCard, trafficCard ]);
	},

	renderOverview(st) {
		const online = (st.profiles || []).filter(p => p.connected);
		const pki = st.pki || {};
		const stor = st.storage || {};

		const activeRows = [
			E('tr', { 'class': 'tr table-titles' }, [
				E('th', { 'class': 'th' }, _('Device')),
				E('th', { 'class': 'th' }, _('Mode & Cipher')),
				E('th', { 'class': 'th' }, _('Virtual IP')),
				E('th', { 'class': 'th' }, _('Remote IP')),
				E('th', { 'class': 'th' }, _('Live Traffic')),
				E('th', { 'class': 'th right' }, _('Actions'))
			])
		];

		if (!online.length) {
			activeRows.push(E('tr', { 'class': 'tr placeholder' }, [
				E('td', { 'class': 'td', 'colspan': 6 }, [
					E('em', {}, _('No devices are currently connected.'))
				])
			]));
		}
		else {
			online.forEach((p, idx) => {
				activeRows.push(E('tr', { 'class': 'tr ' + (idx % 2 ? 'cbi-rowstyle-2' : 'cbi-rowstyle-1') }, [
					E('td', { 'class': 'td', 'data-title': _('Device') }, [
						E('strong', {}, p.name),
						p.note ? E('span', { 'class': 'ikev2-meta' }, p.note) : ''
					]),
					E('td', { 'class': 'td', 'data-title': _('Mode & Cipher') }, [
						badge((p.active_mode || 'vpn').toUpperCase(), 'success'),
						E('span', { 'class': 'ikev2-meta' }, [
							p.cipher || '',
							p.established ? ' · ' + p.established : ''
						])
					]),
					E('td', { 'class': 'td ikev2-mono', 'data-title': _('Virtual IP') }, p.vips || '–'),
					E('td', { 'class': 'td ikev2-mono', 'data-title': _('Remote IP') }, p.remote_ip || '–'),
					E('td', { 'class': 'td', 'data-title': _('Live Traffic') }, '↓ %s · ↑ %s'.format(fmtBytes(p.live_tx), fmtBytes(p.live_rx))),
					E('td', { 'class': 'td right', 'data-title': _('Actions') }, [
						E('button', {
							'class': 'btn cbi-button cbi-button-neutral',
							'click': ui.createHandlerFn(this, 'handleDisconnect', p.name)
						}, _('Disconnect'))
					])
				]));
			});
		}

		const summaryRows = [
			[ _('Server Hostname'), st.hostname || '–' ],
			[ _('Post-Quantum Key Exchange'), fmtPqc(st.pqc) ],
			[ _('Certificate Authority'), pki.ca_present ? '%s (%s %s)'.format(pki.ca_subject || '–', _('until'), fmtCertDate(pki.ca_expiry)) : _('Not initialized') ],
			[ _('Tunnel Network'), '%s%s · MTU %d · %s'.format(
				st.pool_v4 || '10.10.2.10-10.10.2.250',
				st.pool_v6 ? ' · ' + st.pool_v6 : '',
				st.mtu || 1360,
				st.client_to_client ? _('Client-to-client P2P enabled') : _('Client isolation')) ],
			[ _('History Storage'), '%s on flash (%d events · %s)'.format(
				fmtBytes(stor.state_bytes || 0),
				stor.history_entries || 0,
				fmtRetention(stor.max_days)) ]
		];

		return [
			this.renderBanner(st),
			this.renderCards(st),
			section(_('Active Connections'), E('button', {
				'class': 'btn cbi-button cbi-button-neutral',
				'click': () => this.setTab('profiles')
			}, _('Manage Profiles')), [
				E('table', { 'class': 'table ikev2-table' }, activeRows)
			]),
			section(_('Server Summary'), '', [
				E('table', { 'class': 'table' }, summaryRows.map(([ k, v ]) =>
					E('tr', { 'class': 'tr' }, [
						E('td', { 'class': 'td left', 'width': '33%' }, k),
						E('td', { 'class': 'td left' }, v)
					])
				))
			])
		];
	},

	renderProfiles(st) {
		const profiles = st.profiles || [];
		const pki = st.pki || {};

		const headerBtns = E('div', { 'class': 'ikev2-actions' }, [
			pki.ca_cert_present ? E('button', {
				'class': 'btn cbi-button cbi-button-neutral',
				'click': ui.createHandlerFn(this, 'handleDownload', null, 'ca')
			}, _('CA Cert')) : '',
			(pki.ca_present && st.hostname) ? E('button', {
				'class': 'btn cbi-button cbi-button-neutral',
				'click': ui.createHandlerFn(this, 'handleReissueServer')
			}, _('Reissue Server Cert')) : '',
			E('button', {
				'class': 'btn cbi-button cbi-button-action',
				'disabled': pki.ca_present ? null : true,
				'click': ui.createHandlerFn(this, 'handleAddDevice')
			}, _('+ Add Device'))
		]);

		const rows = [
			E('tr', { 'class': 'tr table-titles' }, [
				E('th', { 'class': 'th' }, _('Device')),
				E('th', { 'class': 'th' }, _('Status')),
				E('th', { 'class': 'th' }, _('Activity & Traffic')),
				E('th', { 'class': 'th' }, _('Certificate')),
				E('th', { 'class': 'th right' }, _('Actions'))
			])
		];

		if (!profiles.length) {
			rows.push(E('tr', { 'class': 'tr placeholder' }, [
				E('td', { 'class': 'td', 'colspan': 5 }, [
					E('em', {}, pki.ca_present
						? _('No client profiles issued yet. Click "+ Add Device" to create one.')
						: _('Initialize the Certificate Authority on the Overview tab to issue client profiles.'))
				])
			]));
		}
		else {
			profiles.forEach((p, idx) => {
				let statusNodes;
				if (p.connected) {
					const modeLabel = (p.active_mode || 'vpn').toUpperCase();
					statusNodes = [
						badge(_('Connected · %s').format(modeLabel), 'success'),
						p.vips ? E('span', { 'class': 'ikev2-meta ikev2-mono' }, p.vips) : '',
						E('span', { 'class': 'ikev2-meta' }, [
							p.remote_ip || '',
							p.established ? ' · ' + p.established : '',
							p.cipher ? ' · ' + p.cipher : ''
						])
					];
				}
				else if (p.status === 'revoked') {
					statusNodes = [
						badge(_('Revoked'), 'warning'),
						p.revoked_at ? E('span', { 'class': 'ikev2-meta' }, fmtDate(p.revoked_at)) : ''
					];
				}
				else {
					statusNodes = [
						badge(_('Offline'), ''),
						p.last_ip ? E('span', { 'class': 'ikev2-meta' }, _('Last IP: %s').format(p.last_ip)) : ''
					];
				}

				const activityNodes = [
					E('span', {}, p.connected
						? _('Live: ↓ %s · ↑ %s').format(fmtBytes(p.live_tx), fmtBytes(p.live_rx))
						: (p.last_seen ? _('Last seen %s').format(ago(p.last_seen)) : _('Never connected'))),
					E('span', { 'class': 'ikev2-meta' }, [
						_('Total: ↓ %s · ↑ %s').format(fmtBytes(p.total_tx), fmtBytes(p.total_rx)),
						p.sessions ? ' · ' + _('%d sessions').format(p.sessions) : ''
					])
				];

				const certNodes = p.managed ? [
					E('span', { 'title': p.serial ? _('Serial: %s').format(p.serial) : '' }, fmtCertDate(p.expiry)),
					p.created ? E('span', { 'class': 'ikev2-meta' }, _('Issued %s').format(fmtDate(p.created))) : ''
				] : [ E('em', {}, _('External')) ];

				const actions = [];
				if (p.managed && p.status === 'active') {
					actions.push(
						E('button', {
							'class': 'btn cbi-button cbi-button-action',
							'title': _('Download VPN profiles & setup details for Apple, Android, Windows, or Linux'),
							'click': ui.createHandlerFn(this, 'handleDownloadModal', p)
						}, _('Download')),
						E('button', {
							'class': 'btn cbi-button cbi-button-neutral',
							'title': _('Edit device name, note, static IP, allowed tunnel modes, On-Demand, or reissue/revoke'),
							'click': ui.createHandlerFn(this, 'handleEditModal', p)
						}, _('Edit'))
					);
				}
				if (p.connected) {
					actions.push(E('button', {
						'class': 'btn cbi-button cbi-button-neutral',
						'click': ui.createHandlerFn(this, 'handleDisconnect', p.name)
					}, _('Disconnect')));
				}
				if (p.managed && p.status === 'revoked') {
					actions.push(E('button', {
						'class': 'btn cbi-button cbi-button-negative',
						'click': ui.createHandlerFn(this, 'handleDelete', p.name)
					}, _('Delete')));
				}

				const chips = [];
				if (p.mode === 'split')
					chips.push(badge(_('Split only'), 'notice'));
				else if (p.mode === 'full')
					chips.push(badge(_('Full only'), 'notice'));
				if (p.static_ip4)
					chips.push(badge(p.static_ip4, ''));
				if (p.static_ip6)
					chips.push(badge(p.static_ip6, ''));
				if (p.ondemand === 'off')
					chips.push(badge(_('Manual'), ''));
				else if (p.ondemand === 'always')
					chips.push(badge(_('Always On'), ''));
				else if (p.ondemand === 'custom')
					chips.push(badge(_('Custom Wi-Fi'), ''));

				rows.push(E('tr', { 'class': 'tr ' + (idx % 2 ? 'cbi-rowstyle-2' : 'cbi-rowstyle-1') }, [
					E('td', { 'class': 'td', 'data-title': _('Device') }, [
						E('span', { 'class': 'ikev2-name' }, p.name),
						!p.managed ? badge(_('external'), 'notice') : '',
						p.note ? E('span', { 'class': 'ikev2-meta' }, p.note) : '',
						chips.length ? E('div', { 'class': 'ikev2-chips' }, chips) : ''
					]),
					E('td', { 'class': 'td', 'data-title': _('Status') }, statusNodes),
					E('td', { 'class': 'td', 'data-title': _('Activity & Traffic') }, activityNodes),
					E('td', { 'class': 'td', 'data-title': _('Certificate') }, certNodes),
					E('td', { 'class': 'td right', 'data-title': _('Actions') }, [
						E('div', { 'class': 'ikev2-actions ikev2-row-actions' }, actions)
					])
				]));
			});
		}

		return [
			this.renderBanner(st),
			section(_('Client Profiles'), headerBtns, [
				E('table', { 'class': 'table ikev2-table' }, rows)
			])
		];
	},

	renderHistory(st) {
		const allHist = st.history || [];
		const stor = st.storage || {};
		const devices = Array.from(new Set(allHist.map(h => h.profile).filter(Boolean))).sort();
		const filterVal = this.historyFilter || '';
		const filtered = filterVal ? allHist.filter(h => h.profile === filterVal) : allHist;
		const shown = this.allHistory ? filtered : filtered.slice(0, HISTORY_SHOWN);

		const maxBytes = (stor.max_kb || 0) * 1024;
		const usedBytes = stor.history_bytes || 0;
		const pct = maxBytes ? Math.min(100, Math.round(usedBytes * 100 / maxBytes)) : 0;

		const storageCard = E('div', { 'class': 'cbi-section' }, [
			E('div', { 'class': 'ikev2-storage-row' }, [
				E('div', {}, [
					E('strong', {}, _('History Storage (Router Flash)')),
					E('span', { 'class': 'ikev2-meta' }, _('%s · kept across reboots and firmware upgrades').format(stor.path || '/etc/mx4300-ikev2'))
				]),
				E('div', { 'class': 'ikev2-actions' }, [
					E('button', {
						'class': 'btn cbi-button cbi-button-neutral',
						'click': () => this.setTab('settings')
					}, _('Retention Settings')),
					allHist.length ? E('button', {
						'class': 'btn cbi-button cbi-button-negative',
						'click': ui.createHandlerFn(this, 'handleClearHistory')
					}, _('Clear History')) : ''
				])
			]),
			maxBytes ? E('div', { 'class': 'ikev2-storage-bar' }, [
				E('i', { 'style': 'width:%d%%'.format(pct) })
			]) : '',
			E('small', { 'class': 'ikev2-meta' }, [
				maxBytes
					? _('Log file: %s / %s (%d%%) · Total folder: %s · %d events · Keep up to %s')
						.format(fmtBytes(usedBytes), fmtBytes(maxBytes), pct, fmtBytes(stor.state_bytes || 0), stor.history_entries || 0, fmtRetention(stor.max_days))
					: _('Log file: %s (unlimited) · Total folder: %s · %d events · Keep up to %s')
						.format(fmtBytes(usedBytes), fmtBytes(stor.state_bytes || 0), stor.history_entries || 0, fmtRetention(stor.max_days))
			])
		]);

		const filterSelect = E('select', {
			'class': 'cbi-input-select',
			'style': 'width:auto',
			'change': ev => {
				this.historyFilter = ev.target.value;
				this.allHistory = false;
				this.renderAll();
			}
		}, [
			E('option', { 'value': '', 'selected': filterVal === '' ? '' : null }, _('All devices (%d)').format(allHist.length))
		].concat(devices.map(d =>
			E('option', { 'value': d, 'selected': filterVal === d ? '' : null }, d)
		)));

		const rows = [
			E('tr', { 'class': 'tr table-titles' }, [
				E('th', { 'class': 'th' }, _('Time')),
				E('th', { 'class': 'th' }, _('Device')),
				E('th', { 'class': 'th' }, _('Event')),
				E('th', { 'class': 'th' }, _('Remote IP')),
				E('th', { 'class': 'th' }, _('Virtual IP')),
				E('th', { 'class': 'th' }, _('Session'))
			])
		];

		if (!shown.length) {
			rows.push(E('tr', { 'class': 'tr placeholder' }, [
				E('td', { 'class': 'td', 'colspan': 6 }, [
					E('em', {}, _('No connection events recorded yet.'))
				])
			]));
		}
		else {
			shown.forEach((h, idx) => {
				const isUp = h.event === 'up';
				rows.push(E('tr', { 'class': 'tr ' + (idx % 2 ? 'cbi-rowstyle-2' : 'cbi-rowstyle-1') }, [
					E('td', { 'class': 'td', 'data-title': _('Time') }, [
						fmtDate(h.time),
						E('span', { 'class': 'ikev2-meta' }, ago(h.time))
					]),
					E('td', { 'class': 'td', 'data-title': _('Device') }, [
						E('strong', {}, h.profile || '–'),
						E('span', { 'class': 'ikev2-meta' }, (h.mode || 'vpn').toUpperCase())
					]),
					E('td', { 'class': 'td', 'data-title': _('Event') }, [
						badge(isUp ? _('Connected') : _('Disconnected'), isUp ? 'success' : '')
					]),
					E('td', { 'class': 'td ikev2-mono', 'data-title': _('Remote IP') }, h.remote_ip || '–'),
					E('td', { 'class': 'td ikev2-mono', 'data-title': _('Virtual IP') }, h.vips || '–'),
					E('td', { 'class': 'td', 'data-title': _('Session') }, isUp
						? '–'
						: [
							fmtDuration(h.duration),
							(h.rx || h.tx) ? E('span', { 'class': 'ikev2-meta' }, '↓ %s · ↑ %s'.format(fmtBytes(h.tx), fmtBytes(h.rx))) : ''
						])
				]));
			});
		}

		const body = [ E('table', { 'class': 'table ikev2-table' }, rows) ];
		if (filtered.length > HISTORY_SHOWN) {
			body.push(E('button', {
				'class': 'btn cbi-button cbi-button-neutral ikev2-more',
				'click': () => {
					this.allHistory = !this.allHistory;
					this.renderAll();
				}
			}, this.allHistory
				? _('Show fewer')
				: _('Show %d earlier events').format(filtered.length - HISTORY_SHOWN)));
		}

		return [
			storageCard,
			section(_('Connection Events'), E('div', { 'class': 'ikev2-actions' }, [
				devices.length > 1 ? filterSelect : ''
			]), body)
		];
	},

	renderAll() {
		const st = this.status || {};
		if (st.error) {
			dom.content(this.panes.overview, E('div', { 'class': 'alert-message error' }, [ st.error ]));
			return;
		}

		const activeProfiles = (st.profiles || []).filter(p => p.status === 'active').length;
		const histCount = (st.storage && st.storage.history_entries) || (st.history || []).length;
		if (this.tabCounts) {
			this.tabCounts.profiles.textContent = activeProfiles ? '(%d)'.format(activeProfiles) : '';
			this.tabCounts.history.textContent = histCount ? '(%d)'.format(histCount) : '';
		}

		dom.content(this.panes.overview, this.renderOverview(st));
		dom.content(this.panes.profiles, this.renderProfiles(st));
		dom.content(this.panes.history, this.renderHistory(st));
	},

	render([ st ]) {
		if (!document.querySelector('style[data-mx4300-ikev2]'))
			document.head.appendChild(E('style', { 'data-mx4300-ikev2': '' }, CSS));

		this.status = st || {};
		this.activeTab = 'overview';

		const m = new form.Map('mx4300-ikev2');
		const s = m.section(form.NamedSection, 'main', 'ikev2', _('Server Settings'));
		s.tab('simple', _('Simple'));
		s.tab('advanced', _('Advanced'));

		let o;

		/* ---- Simple tab ---- */
		o = s.taboption('simple', form.Flag, 'enabled', _('Enable IKEv2 VPN'),
			_('Manages the xfrm0 interface, firewall rules, DNS binding, and strongSwan IKEv2 server.'));
		o.rmempty = false;

		o = s.taboption('simple', form.Value, 'hostname', _('Server hostname'),
			_('Public DDNS hostname or IP address that clients connect to (used as server identity and in exported profiles).'));
		o.placeholder = 'vpn.example.com';
		o.datatype = 'host';

		o = s.taboption('simple', form.Value, 'home_ssid', _('Home Wi-Fi SSID'),
			_('Optional. Split-tunnel Apple On-Demand profiles automatically disconnect on this Wi-Fi network and reconnect when away.'));
		o.placeholder = _('Leave empty to always stay connected');

		o = s.taboption('simple', form.Value, 'split_subnets', _('Split-tunnel subnets'),
			_('Comma-separated local networks routed over the Split tunnel. Leave empty to auto-detect LAN and ULA subnets.'));
		o.placeholder = st.detected_split_subnets || '192.168.1.0/24';

		o = s.taboption('simple', form.Flag, 'allow_lan', _('Allow LAN access'),
			_('Bidirectional routed access between VPN clients and LAN (no NAT, enabling direct P2P apps such as RustDesk).'));
		o.default = '1';

		o = s.taboption('simple', form.Flag, 'client_to_client', _('Allow client-to-client (P2P)'),
			_('Allows connected VPN clients to communicate directly with each other across the VPN subnet.'));
		o.default = '1';

		o = s.taboption('simple', form.Flag, 'allow_wan', _('Allow internet access (Full tunnel)'),
			_('Permits Full-tunnel clients to route internet traffic out through the router\'s WAN.'));
		o.default = '1';

		o = s.taboption('simple', form.Flag, 'allow_iot', _('Allow IoT zone access'),
			_('Permits VPN clients to reach devices in the "iot" / "lan_iot" firewall zone (if present).'));
		o.default = '0';

		if (st.pqc && st.pqc.supported) {
			o = s.taboption('simple', form.ListValue, 'pqc_mode', _('Post-Quantum Key Exchange (ML-KEM)'),
				_('Adds RFC 9370 hybrid ML-KEM-768 key exchange with AES-256-GCM to protect against "harvest now, decrypt later" attacks. Zero data-plane slowdown; re-download Apple .mobileconfig profiles after changing.'));
			o.value('off', _('Off — Classical ECP-256 only'));
			o.value('hybrid', _('Hybrid ML-KEM-768 with classical fallback (Recommended)'));
			o.value('strict', _('Strict Hybrid ML-KEM-768 (no fallback)'));
			o.default = 'off';
		}

		if (st.hw && st.hw.supported) {
			o = s.taboption('simple', form.Flag, 'hw_offload', _('Hardware IPsec offload (NSS Core 1)'),
				_('Boots NSS Core 1 and the EIP-197 crypto engine for inline XFRM IPsec offload. When off, IPsec uses the CPU\'s ARMv8 AES-CE instructions.'));
			o.default = '0';
		}

		o = s.taboption('simple', form.ListValue, 'history_max_days', _('Connection history retention'),
			_('Automatically prune connection log entries older than this period (stored on router flash in /etc/mx4300-ikev2).'));
		o.value('7', _('7 days (1 week)'));
		o.value('30', _('30 days (1 month)'));
		o.value('90', _('90 days (3 months, default)'));
		o.value('180', _('180 days (6 months)'));
		o.value('365', _('365 days (1 year)'));
		o.value('0', _('Unlimited (capped by max size below)'));
		o.default = '90';

		o = s.taboption('simple', form.ListValue, 'history_max_kb', _('Connection history max size'),
			_('Maximum flash space allowed for the connection history log (~100 bytes per event; 512 KiB holds ~5,000 events).'));
		o.value('64', _('64 KiB (~600 events)'));
		o.value('256', _('256 KiB (~2,500 events)'));
		o.value('512', _('512 KiB (~5,000 events, default)'));
		o.value('1024', _('1 MiB (~10,000 events)'));
		o.value('4096', _('4 MiB (~40,000 events)'));
		o.value('0', _('Unlimited (capped by retention days above)'));
		o.default = '512';

		/* ---- Advanced tab ---- */
		o = s.taboption('advanced', form.Value, 'ca_cn', _('CA Common Name'),
			_('Display name used for the private Certificate Authority and exported profiles.'));
		o.placeholder = 'Home VPN CA';

		o = s.taboption('advanced', form.Value, 'cert_days', _('Certificate validity (days)'),
			_('Lifetime in days for newly issued client and server certificates.'));
		o.datatype = 'range(30,7300)';
		o.placeholder = '3650';

		o = s.taboption('advanced', form.Value, 'vpn_ip4', _('VPN gateway IPv4'),
			_('Static IPv4 address assigned to the router\'s xfrm0 interface (default /24).'));
		o.datatype = 'ip4addr';
		o.placeholder = '10.10.2.1';

		o = s.taboption('advanced', form.Value, 'pool_v4', _('IPv4 client pool'),
			_('Dynamic address range handed out to connecting clients.'));
		o.placeholder = '10.10.2.10-10.10.2.250';

		o = s.taboption('advanced', form.Value, 'dns_v4', _('IPv4 DNS server'),
			_('DNS server pushed to VPN clients (typically the VPN gateway IPv4).'));
		o.datatype = 'ip4addr';
		o.placeholder = '10.10.2.1';

		o = s.taboption('advanced', form.Value, 'vpn_ip6', _('VPN gateway IPv6 (optional)'),
			_('Static IPv6 ULA address with prefix length for xfrm0, e.g. fd00:1234:5678:2::1/64. Leave empty for IPv4-only.'));
		o.placeholder = _('Optional (IPv4-only if empty)');

		o = s.taboption('advanced', form.Value, 'pool_v6', _('IPv6 client pool (optional)'),
			_('Dynamic IPv6 ULA range handed out to clients, e.g. fd00:1234:5678:2::10-fd00:1234:5678:2::ff.'));

		o = s.taboption('advanced', form.Value, 'dns_v6', _('IPv6 DNS server (optional)'),
			_('IPv6 DNS server pushed to clients (typically the VPN gateway IPv6 without prefix length).'));

		o = s.taboption('advanced', form.Value, 'mtu', _('Tunnel MTU'),
			_('MTU on xfrm0. 1360 avoids IPv6/cellular fragmentation (LTE/5G MTU is 1428).'));
		o.datatype = 'range(1280,1500)';
		o.placeholder = '1360';

		o = s.taboption('advanced', form.Value, 'if_id', _('XFRM interface ID'),
			_('Numeric XFRM interface ID binding strongSwan policies to xfrm0.'));
		o.datatype = 'range(1,65535)';
		o.placeholder = '1';

		o = s.taboption('advanced', form.Value, 'ike_proposals', _('Classical IKEv2 proposals'),
			_('Comma-separated strongSwan IKE proposals (used directly when PQC is Off, or as fallback when PQC is Hybrid).'));
		o.placeholder = 'aes256gcm16-prfsha256-ecp256,aes128gcm16-prfsha256-ecp256,aes256-sha256-ecp256';

		o = s.taboption('advanced', form.Value, 'esp_proposals', _('Classical ESP child proposals'),
			_('Comma-separated strongSwan ESP proposals (used directly when PQC is Off, or as fallback when PQC is Hybrid).'));
		o.placeholder = 'aes128gcm16-ecp256,aes256gcm16-ecp256,aes128gcm16,aes256gcm16';

		o = s.taboption('advanced', form.Value, 'rekey_ike', _('IKE rekey interval'));
		o.placeholder = '24h';

		o = s.taboption('advanced', form.Value, 'rekey_child', _('Child SA rekey interval'));
		o.placeholder = '8h';

		o = s.taboption('advanced', form.Value, 'dpd_delay', _('Dead Peer Detection delay'));
		o.placeholder = '30s';

		o = s.taboption('advanced', form.ListValue, 'log_level', _('Log verbosity'));
		o.value('0', _('Errors only (0)'));
		o.value('1', _('Normal (1)'));
		o.value('2', _('Debug (2)'));
		o.default = '1';

		return m.render().then(mapEl => {
			this.tabCounts = {
				profiles: E('span', { 'class': 'ikev2-tab-count' }),
				history: E('span', { 'class': 'ikev2-tab-count' })
			};

			const tabs = [
				[ 'overview', _('Overview'), null ],
				[ 'profiles', _('Profiles'), this.tabCounts.profiles ],
				[ 'history', _('History'), this.tabCounts.history ],
				[ 'settings', _('Settings'), null ]
			];

			this.tabBar = E('ul', { 'class': 'cbi-tabmenu ikev2-tabs' }, tabs.map(([ id, label, extra ]) =>
				E('li', {
					'class': (id === this.activeTab) ? 'cbi-tab' : 'cbi-tab-disabled',
					'data-tab': id
				}, [
					E('a', {
						'href': '#',
						'click': ev => {
							ev.preventDefault();
							this.setTab(id);
						}
					}, extra ? [ label, extra ] : [ label ])
				])
			));

			this.panes = {
				overview: E('div', { 'class': 'ikev2-pane' }),
				profiles: E('div', { 'class': 'ikev2-pane hidden' }),
				history: E('div', { 'class': 'ikev2-pane hidden' }),
				settings: E('div', { 'class': 'ikev2-pane hidden' }, [ mapEl ])
			};

			this.renderAll();
			poll.add(() => this.refresh(), 5);

			/* Hide LuCI's Save & Apply footer until the Settings tab is selected. */
			window.requestAnimationFrame(() => this.setTab(this.activeTab));

			return E('div', { 'class': 'ikev2-shell' }, [
				E('div', {}, [
					E('h2', {}, _('IKEv2 VPN')),
					E('div', { 'class': 'cbi-map-descr' },
						_('Route-based XFRM IKEv2/IPsec server with ECDSA P-256 certificates, optional ML-KEM post-quantum key exchange, multi-platform profile downloads, and live tunnel telemetry.'))
				]),
				this.tabBar,
				this.panes.overview,
				this.panes.profiles,
				this.panes.history,
				this.panes.settings
			]);
		});
	}
});
