"""
Capture full Overview page with all sections visible
"""
import asyncio
from playwright.async_api import async_playwright

async def capture_overview():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context(viewport={'width': 1920, 'height': 1080})
        page = await context.new_page()
        
        await page.goto("http://localhost:5173", wait_until='domcontentloaded', timeout=60000)
        await page.wait_for_timeout(3000)
        
        # Take full page screenshot
        await page.screenshot(path='screenshots/01_overview_full.png', full_page=True)
        
        # Check for specific elements
        kpi_cards = await page.locator('[class*="card"]').count()
        print(f"KPI Cards found: {kpi_cards}")
        
        # Check for risk heatmap
        heatmap = await page.locator('text=/risk/i').count()
        print(f"Risk-related elements: {heatmap}")
        
        # Check for network graph
        canvas = await page.locator('canvas').count()
        print(f"Canvas elements (network graph): {canvas}")
        
        # Check for vulnerability callouts
        callouts = await page.locator('[class*="alert"], [class*="callout"], [class*="warning"]').count()
        print(f"Callout elements: {callouts}")
        
        await browser.close()

if __name__ == "__main__":
    asyncio.run(capture_overview())
