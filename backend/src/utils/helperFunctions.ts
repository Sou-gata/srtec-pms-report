const os = require("os");
function formatDate(dateString: string | Date | any): string {
    if (!dateString) return "";
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return "";
    const yyyy = d.getUTCFullYear();
    const mm = (d.getUTCMonth() + 1).toString().padStart(2, "0");
    const dd = d.getUTCDate().toString().padStart(2, "0");
    return `${dd}/${mm}/${yyyy}`;
}

function formatDateTime(dateString: string | Date | any): string {
    if (!dateString) return "";
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return "";
    const yyyy = d.getUTCFullYear();
    const mm = (d.getUTCMonth() + 1).toString().padStart(2, "0");
    const dd = d.getUTCDate().toString().padStart(2, "0");
    const hh = d.getUTCHours().toString().padStart(2, "0");
    const min = d.getUTCMinutes().toString().padStart(2, "0");
    const ss = d.getUTCSeconds().toString().padStart(2, "0");
    return `${dd}/${mm}/${yyyy} ${hh}:${min}:${ss}`;
}

function getcurrentTimeStamp(): string {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = (d.getMonth() + 1).toString().padStart(2, "0");
    const dd = d.getDate().toString().padStart(2, "0");
    const hh = d.getHours().toString().padStart(2, "0");
    const min = d.getMinutes().toString().padStart(2, "0");
    const ss = d.getSeconds().toString().padStart(2, "0");
    return `${yyyy}${mm}${dd}${hh}${min}${ss}`;
}

function parseToLocalSQLDate(isoString: string | any): Date | null {
    if (!isoString) return null;
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return null;
    return d;
}

function subtractTime(
    sqlDate: string | undefined | null,
    timeToSubtract: string | undefined | null
): string {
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

function getLocalIPv4(): string {
    const interfaces = os.networkInterfaces();
    for (const interfaceName in interfaces) {
        const networkInterface = interfaces[interfaceName];
        for (const net of networkInterface) {
            if (net.family === "IPv4" && !net.internal) {
                return net.address;
            }
        }
    }
    return "No local IPv4 address found";
}

const helperFunctions = {
    formatDate,
    formatDateTime,
    getcurrentTimeStamp,
    parseToLocalSQLDate,
    subtractTime,
    getLocalIPv4,
};

export default helperFunctions;
