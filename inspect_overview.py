"""
Detailed inspection of Overview page sections
"""
import asyncio
from playwright.async_api import async_playwright

async def inspect_overview():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context(viewport={'width': 1920, 'height': 1080})
        page = await context.new_page()
        
        await page.goto("http://localhost:5173", wait_until='domcontentloaded', timeout=60000)
        await page.wait_for_timeout(3000)
        
        print("=" * 60)
        print("OVERVIEW PAGE INSPECTION")
        print("=" * 60)
        
        # 1. Check KPI Cards
        print("\n1. KPI CARDS")
        kpi_titles = await page.locator('text=/Avg HHI|Critical Consumers|Spare Capacity|Strategic Reserves|High-Likelihood/i').all_text_contents()
        print(f"   Found {len(kpi_titles)} KPI card titles:")
        for title in kpi_titles:
            print(f"   - {title}")
        
        # 2. Check Risk Heatmap
        print("\n2. RISK HEATMAP")
        heatmap_title = await page.locator('text=/Consumer Risk Heatmap/i').count()
        print(f"   Heatmap section title: {'[FOUND]' if heatmap_title > 0 else '[NOT FOUND]'}")
        
        # 3. Check Trade Network section
        print("\n3. TRADE NETWORK")
        network_title = await page.locator('text=/Trade Network/i').count()
        print(f"   Network section title: {'[FOUND]' if network_title > 0 else '[NOT FOUND]'}")
        canvas = await page.locator('canvas').count()
        print(f"   Canvas element: {'[FOUND]' if canvas > 0 else '[NOT FOUND]'}")
        explore_button = await page.locator('text=/Explore Network/i').count()
        print(f"   Explore Network button: {'[FOUND]' if explore_button > 0 else '[NOT FOUND]'}")
        
        # 4. Check Vulnerability Callout
        print("\n4. VULNERABILITY CALLOUT")
        # Look for common vulnerability-related text
        vuln_section = await page.locator('[class*="callout"], [class*="vulnerability"]').count()
        print(f"   Vulnerability callout elements: {vuln_section}")
        
        # Take screenshot of top section
        await page.screenshot(path='screenshots/overview_top.png', clip={'x': 0, 'y': 0, 'width': 1920, 'height': 600})
        print("\n   Screenshot saved: screenshots/overview_top.png")
        
        # Scroll down and take another screenshot
        await page.evaluate('window.scrollTo(0, 600)')
        await page.wait_for_timeout(500)
        await page.screenshot(path='screenshots/overview_middle.png', clip={'x': 0, 'y': 0, 'width': 1920, 'height': 1080})
        print("   Screenshot saved: screenshots/overview_middle.png")
        
        # Get full page height
        height = await page.evaluate('document.body.scrollHeight')
        print(f"\n   Full page height: {height}px")
        
        await browser.close()
        print("\n" + "=" * 60)

if __name__ == "__main__":
    asyncio.run(inspect_overview())
