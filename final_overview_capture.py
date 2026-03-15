"""
Final comprehensive Overview page capture
"""
import asyncio
from playwright.async_api import async_playwright

async def final_capture():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context(viewport={'width': 1920, 'height': 1200})
        page = await context.new_page()
        
        await page.goto("http://localhost:5173", wait_until='load', timeout=60000)
        await page.wait_for_timeout(5000)  # Wait for all content
        
        # Force scroll to absolute top
        await page.evaluate('window.scrollTo(0, 0)')
        await page.wait_for_timeout(1000)
        
        # Wait for KPI cards to be visible
        await page.wait_for_selector('text=Avg HHI', state='visible', timeout=10000)
        
        # Get the actual rendered content height
        content_info = await page.evaluate('''() => {
            const main = document.querySelector('main') || document.body;
            return {
                scrollHeight: main.scrollHeight,
                clientHeight: main.clientHeight,
                offsetTop: main.offsetTop
            };
        }''')
        
        print(f"Content info: {content_info}")
        
        # Take full page screenshot
        await page.screenshot(path='screenshots/overview_final.png', full_page=True)
        print("Final overview screenshot saved")
        
        # Also take a standard viewport screenshot from the top
        await page.screenshot(path='screenshots/overview_viewport.png')
        print("Viewport screenshot saved")
        
        await browser.close()

if __name__ == "__main__":
    asyncio.run(final_capture())
