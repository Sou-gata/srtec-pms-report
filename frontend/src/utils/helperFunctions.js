export function bufferToBase64Image(buffer, mimeType = "image/png") {
    if (!buffer) return null;

    let binary = "";
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer.data || buffer);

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
    const yyyy = d.getFullYear();
    const mm = (d.getMonth() + 1).toString().padStart(2, "0");
    const dd = d.getDate().toString().padStart(2, "0");
    const hh = d.getHours().toString().padStart(2, "0");
    const min = d.getMinutes().toString().padStart(2, "0");
    const ss = d.getSeconds().toString().padStart(2, "0");

    return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}
