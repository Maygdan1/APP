export const tg = window.Telegram.WebApp;
export const API_URL = window.location.origin;

tg.ready();
tg.expand();

export function showAlert(message) {
    try {
        Promise.resolve(tg.showAlert(message)).catch(() => console.warn(message));
    } catch {
        console.warn(message);
    }
}

export function downloadFile(url, fileName) {
    if (typeof tg.downloadFile === 'function') {
        tg.downloadFile({ url, file_name: fileName }, () => {});
        return;
    }
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    link.click();
}

export function openFile(url) {
    if (typeof tg.openLink === 'function') {
        tg.openLink(url);
        return;
    }
    window.open(url, '_blank', 'noopener');
}

let sessionToken = sessionStorage.getItem('session_token');

async function ensureSession() {
    if (sessionToken) return sessionToken;
    const response = await fetch(`${API_URL}/api/auth/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: tg.initData })
    });
    if (!response.ok) throw new Error('Не удалось подтвердить Telegram-сессию');
    const data = await response.json();
    sessionToken = data.token;
    sessionStorage.setItem('session_token', sessionToken);
    return sessionToken;
}

export async function apiFetch(url, options = {}) {
    await ensureSession();
    const send = () => fetch(url, {
        ...options,
        headers: { ...(options.headers || {}), Authorization: `Bearer ${sessionToken}` }
    });
    let response = await send();
    if (response.status === 401) {
        sessionStorage.removeItem('session_token');
        sessionToken = null;
        await ensureSession();
        response = await send();
    }
    return response;
}
