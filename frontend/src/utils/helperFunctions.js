export function bufferToBase64Image(buffer, mimeType = "image/png") {
    if (!buffer) return null;

    let binary = "";
    const bytes =
        buffer instanceof Uint8Array
            ? buffer
            : new Uint8Array(buffer.data || buffer);

    const len = bytes.length;

    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }

    const base64 = btoa(binary);

    return `data:${mimeType};base64,${base64}`;
}

export function formatTimestamp(timestamp) {
    if (!timestamp) return "";
    const d = new Date(timestamp);
    const yyyy = d.getUTCFullYear();
    const mm = (d.getUTCMonth() + 1).toString().padStart(2, "0");
    const dd = d.getUTCDate().toString().padStart(2, "0");
    const hh = d.getUTCHours().toString().padStart(2, "0");
    const min = d.getUTCMinutes().toString().padStart(2, "0");
    const ss = d.getUTCSeconds().toString().padStart(2, "0");

    return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export function subtractTime(sqlDate, timeToSubtract) {
    if (!sqlDate || !timeToSubtract) return "";
    const parts = sqlDate.trim().split(/[\s-:]+/);
    const yyyy = parseInt(parts[0] || "", 10);
    const mm = parseInt(parts[1] || "", 10) - 1;
    const dd = parseInt(parts[2] || "", 10);
    const hh = parts[3] ? parseInt(parts[3] || "", 10) : 0;
    const min = parts[4] ? parseInt(parts[4] || "", 10) : 0;
    const ss = parts[5] ? parseInt(parts[5] || "", 10) : 0;

    const date = new Date(yyyy, mm, dd, hh, min, ss);

    const timeParts = timeToSubtract.trim().split(":");
    const subHours = parseInt(timeParts[0] || "", 10) || 0;
    const subMinutes = parseInt(timeParts[1] || "", 10) || 0;

    date.setHours(date.getHours() - subHours);
    date.setMinutes(date.getMinutes() - subMinutes);

    const outY = date.getFullYear();
    const outM = (date.getMonth() + 1).toString().padStart(2, "0");
    const outD = date.getDate().toString().padStart(2, "0");
    const outH = date.getHours().toString().padStart(2, "0");
    const outMin = date.getMinutes().toString().padStart(2, "0");
    const outSec = date.getSeconds().toString().padStart(2, "0");

    return `${outY}-${outM}-${outD} ${outH}:${outMin}:${outSec}`;
}

export function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(value);
}

export function formatDateTime(dateString) {
    if (!dateString) return "";
    const date = new Date(dateString);
    const pad = (num) => String(num).padStart(2, "0");
    return `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;
}

export function formatDate(dateString) {
    if (!dateString) return "";
    const date = new Date(dateString);
    const pad = (num) => String(num).padStart(2, "0");
    return `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;
}

export function getDateDifferenceInDays(date1, date2) {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    d1.setHours(0, 0, 0, 0);
    d2.setHours(0, 0, 0, 0);
    const diffTime = Math.abs(d2 - d1);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
}
