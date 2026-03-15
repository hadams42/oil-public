"""
Capture Overview with a tall viewport to see all sections
"""
import asyncio
from playwright.async_api import async_playwright

async def capture_tall():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        # Use a taller viewport
        context = await browser.new_context(viewport={'width': 1920, 'height': 2400})
        page = await context.new_page()
        
        await page.goto("http://localhost:5173", wait_until='domcontentloaded', timeout=60000)
        await page.wait_for_timeout(3000)
        
        # Scroll to top
        await page.evaluate('window.scrollTo(0, 0)')
        await page.wait_for_timeout(500)
        
        # Take screenshot
        await page.screenshot(path='screenshots/overview_tall.png', full_page=True)
        print("Tall viewport screenshot saved: screenshots/overview_tall.png")
        
        # Get all section positions
        sections = await page.evaluate('''() => {
            const result = {};
            
            // KPI cards
            const kpiSection = document.querySelector('div.flex.flex-wrap.gap-3');
            if (kpiSection) {
                const rect = kpiSection.getBoundingClientRect();
                result.kpi = { y: rect.y, height: rect.height };
            }
            
            // Heatmap
            const heatmapTitle = Array.from(document.querySelectorAll('h2')).find(h => h.textContent.includes('Consumer Risk Heatmap'));
            if (heatmapTitle) {
                const rect = heatmapTitle.getBoundingClientRect();
                result.heatmap = { y: rect.y, height: rect.height };
            }
            
            // Network
            const networkTitle = Array.from(document.querySelectorAll('h2')).find(h => h.textContent.includes('Trade Network'));
            if (networkTitle) {
                const rect = networkTitle.getBoundingClientRect();
                result.network = { y: rect.y, height: rect.height };
            }
            
            return result;
        }''')
        
        print("\nSection positions:")
        for name, pos in sections.items():
            print(f"  {name}: y={pos['y']}, height={pos['height']}")
        
        await browser.close()

if __name__ == "__main__":
    asyncio.run(capture_tall())
