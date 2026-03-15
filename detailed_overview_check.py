"""
Detailed check of Overview page with console logging
"""
import asyncio
from playwright.async_api import async_playwright

async def detailed_check():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context(viewport={'width': 1920, 'height': 2400})
        page = await context.new_page()
        
        # Collect console messages
        console_messages = []
        page.on('console', lambda msg: console_messages.append(f"[{msg.type}] {msg.text}"))
        
        # Collect errors
        page_errors = []
        page.on('pageerror', lambda exc: page_errors.append(str(exc)))
        
        await page.goto("http://localhost:5173", wait_until='domcontentloaded', timeout=60000)
        print("Page loaded, waiting for content...")
        await page.wait_for_timeout(5000)  # Wait longer
        
        # Check if KPI cards have content
        kpi_content = await page.evaluate('''() => {
            const kpiSection = document.querySelector('div.flex.flex-wrap.gap-3');
            if (!kpiSection) return { found: false };
            
            const cards = kpiSection.querySelectorAll('[class*="card"]');
            const cardData = Array.from(cards).slice(0, 5).map(card => ({
                text: card.textContent.trim().substring(0, 100),
                visible: card.offsetHeight > 0
            }));
            
            return {
                found: true,
                count: cards.length,
                cards: cardData
            };
        }''')
        
        print("\n=== KPI CARDS ===")
        print(f"Found: {kpi_content['found']}")
        if kpi_content['found']:
            print(f"Count: {kpi_content['count']}")
            for i, card in enumerate(kpi_content.get('cards', [])):
                print(f"\nCard {i+1}:")
                print(f"  Visible: {card['visible']}")
                print(f"  Text: {card['text'][:80]}...")
        
        # Check heatmap
        heatmap_content = await page.evaluate('''() => {
            const heatmapTitle = Array.from(document.querySelectorAll('h2')).find(h => h.textContent.includes('Consumer Risk Heatmap'));
            if (!heatmapTitle) return { found: false };
            
            const section = heatmapTitle.parentElement;
            const heatmapGrid = section.querySelector('[class*="grid"]');
            
            return {
                found: true,
                hasGrid: !!heatmapGrid,
                gridChildren: heatmapGrid ? heatmapGrid.children.length : 0
            };
        }''')
        
        print("\n=== HEATMAP ===")
        print(f"Found: {heatmap_content['found']}")
        if heatmap_content['found']:
            print(f"Has grid: {heatmap_content['hasGrid']}")
            print(f"Grid children: {heatmap_content['gridChildren']}")
        
        # Check for console errors
        print("\n=== CONSOLE MESSAGES ===")
        if console_messages:
            for msg in console_messages[:10]:
                print(f"  {msg}")
        else:
            print("  No console messages")
        
        if page_errors:
            print("\n=== PAGE ERRORS ===")
            for err in page_errors:
                print(f"  {err}")
        
        # Take a screenshot with a delay
        await page.screenshot(path='screenshots/overview_debug.png', full_page=True)
        print("\nDebug screenshot saved: screenshots/overview_debug.png")
        
        await browser.close()

if __name__ == "__main__":
    asyncio.run(detailed_check())
