import puppeteer, { Browser } from "puppeteer";

let browser: Browser | null = null;

export const getBrowser = async (): Promise<Browser> => {
    if (browser) {
        try {
            await browser.version();
            return browser;
        } catch (error) {
            browser = null;
        }
    }

    browser = await puppeteer.launch({
        headless: true,
        args: [
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-dev-shm-usage",
            "--disable-gpu",
        ],
    });

    return browser;
};
