"""
Capture just the KPI cards section
"""
import asyncio
from playwright.async_api import async_playwright

async def capture_kpi():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context(viewport={'width': 1920, 'height': 2400})
        page = await context.new_page()
        
        await page.goto("http://localhost:5173", wait_until='domcontentloaded', timeout=60000)
        await page.wait_for_timeout(3000)
        
        # Scroll to top
        await page.evaluate('window.scrollTo(0, 0)')
        await page.wait_for_timeout(500)
        
        # Take screenshot of just the top 250px
        await page.screenshot(path='screenshots/overview_kpi_cards.png', clip={'x': 0, 'y': 0, 'width': 1920, 'height': 250})
        print("KPI cards screenshot saved: screenshots/overview_kpi_cards.png")
        
        # Take screenshot of heatmap section (around y=225)
        await page.screenshot(path='screenshots/overview_heatmap.png', clip={'x': 0, 'y': 200, 'width': 1920, 'height': 350})
        print("Heatmap screenshot saved: screenshots/overview_heatmap.png")
        
        # Take screenshot of network section (around y=545)
        await page.screenshot(path='screenshots/overview_network_section.png', clip={'x': 0, 'y': 520, 'width': 1920, 'height': 600})
        print("Network section screenshot saved: screenshots/overview_network_section.png")
        
        await browser.close()

if __name__ == "__main__":
    asyncio.run(capture_kpi())
