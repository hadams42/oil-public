"""
Capture all sections of the Overview page
"""
import asyncio
from playwright.async_api import async_playwright

async def capture_sections():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context(viewport={'width': 1920, 'height': 1080})
        page = await context.new_page()
        
        await page.goto("http://localhost:5173", wait_until='domcontentloaded', timeout=60000)
        await page.wait_for_timeout(3000)
        
        # Scroll to top first
        await page.evaluate('window.scrollTo(0, 0)')
        await page.wait_for_timeout(500)
        
        # Get page dimensions
        dimensions = await page.evaluate('''() => {
            return {
                scrollHeight: document.body.scrollHeight,
                clientHeight: document.documentElement.clientHeight,
                scrollWidth: document.body.scrollWidth
            }
        }''')
        
        print(f"Page dimensions:")
        print(f"  Scroll height: {dimensions['scrollHeight']}px")
        print(f"  Client height: {dimensions['clientHeight']}px")
        print(f"  Scroll width: {dimensions['scrollWidth']}px")
        
        # Take full page screenshot
        await page.screenshot(path='screenshots/overview_complete.png', full_page=True)
        print(f"\nFull page screenshot saved: screenshots/overview_complete.png")
        
        # Check if KPI cards are visible
        kpi_section = await page.locator('div.flex.flex-wrap.gap-3').bounding_box()
        if kpi_section:
            print(f"\nKPI Cards section found at y={kpi_section['y']}")
        
        # Check heatmap position
        heatmap = await page.locator('text=/Consumer Risk Heatmap/i').bounding_box()
        if heatmap:
            print(f"Heatmap section found at y={heatmap['y']}")
        
        # Check network position
        network = await page.locator('text=/Trade Network/i').bounding_box()
        if network:
            print(f"Network section found at y={network['y']}")
        
        await browser.close()

if __name__ == "__main__":
    asyncio.run(capture_sections())
