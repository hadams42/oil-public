"""
Test script for Oil Trade Risk Intelligence Dashboard
Navigates through all pages and takes screenshots
"""
import asyncio
from playwright.async_api import async_playwright
import json
from datetime import datetime

async def test_dashboard():
    results = []
    
    async with async_playwright() as p:
        # Launch browser
        browser = await p.chromium.launch(headless=False)
        context = await browser.new_context(viewport={'width': 1920, 'height': 1080})
        page = await context.new_page()
        
        # Enable console logging
        console_messages = []
        page.on('console', lambda msg: console_messages.append({
            'type': msg.type,
            'text': msg.text
        }))
        
        # Enable error tracking
        page_errors = []
        page.on('pageerror', lambda exc: page_errors.append(str(exc)))
        
        base_url = "http://localhost:5173"
        
        # Test 1: Overview Page
        print("Testing Overview Page...")
        console_messages.clear()
        page_errors.clear()
        
        await page.goto(base_url, wait_until='domcontentloaded', timeout=60000)
        await page.wait_for_timeout(3000)  # Wait for React to render and animations
        
        await page.screenshot(path='screenshots/01_overview.png', full_page=True)
        
        # Check for key elements
        kpi_cards = await page.locator('[class*="card"]').count()
        has_heatmap = await page.locator('text=/risk.*heatmap/i').count() > 0 or await page.locator('[class*="heatmap"]').count() > 0
        
        errors = [msg for msg in console_messages if msg['type'] == 'error']
        
        results.append({
            'page': 'Overview',
            'url': base_url,
            'status': 'PASS' if not page_errors else 'FAIL',
            'elements_found': {
                'cards': kpi_cards,
                'heatmap': has_heatmap
            },
            'console_errors': errors,
            'page_errors': page_errors
        })
        
        # Test 2: Network Explorer
        print("Testing Network Explorer...")
        console_messages.clear()
        page_errors.clear()
        
        network_link = page.locator('text=/network/i').first
        if await network_link.count() > 0:
            await network_link.click()
            await page.wait_for_timeout(2000)
            await page.screenshot(path='screenshots/02_network.png', full_page=True)
            
            has_graph = await page.locator('canvas, svg').count() > 0
            has_config = await page.locator('[class*="config"], [class*="panel"]').count() > 0
            
            errors = [msg for msg in console_messages if msg['type'] == 'error']
            
            results.append({
                'page': 'Network Explorer',
                'url': f'{base_url}/network',
                'status': 'PASS' if not page_errors else 'FAIL',
                'elements_found': {
                    'graph': has_graph,
                    'config_panel': has_config
                },
                'console_errors': errors,
                'page_errors': page_errors
            })
        
        # Test 3: Scenarios
        print("Testing Scenarios Page...")
        console_messages.clear()
        page_errors.clear()
        
        scenarios_link = page.locator('text=/scenarios/i').first
        if await scenarios_link.count() > 0:
            await scenarios_link.click()
            await page.wait_for_timeout(2000)
            await page.screenshot(path='screenshots/03_scenarios.png', full_page=True)
            
            has_cards = await page.locator('[class*="card"]').count() > 0
            has_charts = await page.locator('svg, canvas').count() > 0
            
            errors = [msg for msg in console_messages if msg['type'] == 'error']
            
            results.append({
                'page': 'Scenarios',
                'url': f'{base_url}/scenarios',
                'status': 'PASS' if not page_errors else 'FAIL',
                'elements_found': {
                    'cards': has_cards,
                    'charts': has_charts
                },
                'console_errors': errors,
                'page_errors': page_errors
            })
        
        # Test 4: Supply & Risk
        print("Testing Supply & Risk Page...")
        console_messages.clear()
        page_errors.clear()
        
        supply_link = page.locator('text=/supply.*risk/i').first
        if await supply_link.count() > 0:
            await supply_link.click()
            await page.wait_for_timeout(2000)
            await page.screenshot(path='screenshots/04_supply_risk.png', full_page=True)
            
            has_tabs = await page.locator('[role="tab"], [class*="tab"]').count() > 0
            has_chart = await page.locator('svg, canvas').count() > 0
            
            errors = [msg for msg in console_messages if msg['type'] == 'error']
            
            results.append({
                'page': 'Supply & Risk',
                'url': f'{base_url}/supply-risk',
                'status': 'PASS' if not page_errors else 'FAIL',
                'elements_found': {
                    'tabs': has_tabs,
                    'chart': has_chart
                },
                'console_errors': errors,
                'page_errors': page_errors
            })
        
        # Test 5: Chokepoints
        print("Testing Chokepoints Page...")
        console_messages.clear()
        page_errors.clear()
        
        chokepoints_link = page.locator('text=/chokepoints/i').first
        if await chokepoints_link.count() > 0:
            await chokepoints_link.click()
            await page.wait_for_timeout(2000)
            await page.screenshot(path='screenshots/05_chokepoints.png', full_page=True)
            
            has_cards = await page.locator('[class*="card"]').count() > 0
            has_chart = await page.locator('svg, canvas').count() > 0
            
            errors = [msg for msg in console_messages if msg['type'] == 'error']
            
            results.append({
                'page': 'Chokepoints',
                'url': f'{base_url}/chokepoints',
                'status': 'PASS' if not page_errors else 'FAIL',
                'elements_found': {
                    'cards': has_cards,
                    'dependency_chart': has_chart
                },
                'console_errors': errors,
                'page_errors': page_errors
            })
        
        # Test 6: Resilience
        print("Testing Resilience Page...")
        console_messages.clear()
        page_errors.clear()
        
        resilience_link = page.locator('text=/resilience/i').first
        if await resilience_link.count() > 0:
            await resilience_link.click()
            await page.wait_for_timeout(2000)
            await page.screenshot(path='screenshots/06_resilience.png', full_page=True)
            
            has_scatter = await page.locator('svg, canvas').count() > 0
            has_table = await page.locator('table, [role="table"]').count() > 0
            
            errors = [msg for msg in console_messages if msg['type'] == 'error']
            
            results.append({
                'page': 'Resilience',
                'url': f'{base_url}/resilience',
                'status': 'PASS' if not page_errors else 'FAIL',
                'elements_found': {
                    'scatter_chart': has_scatter,
                    'table': has_table
                },
                'console_errors': errors,
                'page_errors': page_errors
            })
        
        # Test 7: Country Profile (click on a country link)
        print("Testing Country Profile Page...")
        console_messages.clear()
        page_errors.clear()
        
        # Go back to overview to find a country link
        await page.goto(base_url, wait_until='domcontentloaded', timeout=60000)
        await page.wait_for_timeout(2000)
        
        # Look for country links (they might be in the network or other pages)
        country_links = await page.locator('a[href*="/country/"]').count()
        
        if country_links > 0:
            # Force click to bypass canvas overlay
            await page.locator('a[href*="/country/"]').first.click(force=True)
            await page.wait_for_timeout(2000)
            await page.screenshot(path='screenshots/07_country_profile.png', full_page=True)
            
            has_content = await page.locator('h1, h2, [class*="profile"]').count() > 0
            
            errors = [msg for msg in console_messages if msg['type'] == 'error']
            
            results.append({
                'page': 'Country Profile',
                'url': page.url,
                'status': 'PASS' if not page_errors else 'FAIL',
                'elements_found': {
                    'profile_content': has_content
                },
                'console_errors': errors,
                'page_errors': page_errors
            })
        else:
            results.append({
                'page': 'Country Profile',
                'url': 'N/A',
                'status': 'SKIP',
                'note': 'No country links found to test'
            })
        
        await browser.close()
    
    return results

async def main():
    print("Oil Trade Risk Intelligence Dashboard Test")
    print("=" * 60)
    print()
    
    # Create screenshots directory
    import os
    os.makedirs('screenshots', exist_ok=True)
    
    results = await test_dashboard()
    
    # Print summary
    print("\n" + "=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)
    
    for result in results:
        status_symbol = "[PASS]" if result['status'] == 'PASS' else "[FAIL]" if result['status'] == 'FAIL' else "[SKIP]"
        print(f"\n{status_symbol} {result['page']}")
        print(f"  URL: {result['url']}")
        print(f"  Status: {result['status']}")
        
        if 'elements_found' in result:
            print(f"  Elements Found:")
            for key, value in result['elements_found'].items():
                print(f"    - {key}: {value}")
        
        if result.get('console_errors'):
            print(f"  Console Errors: {len(result['console_errors'])}")
            for error in result['console_errors'][:3]:  # Show first 3
                print(f"    - {error['text'][:100]}")
        
        if result.get('page_errors'):
            print(f"  Page Errors: {len(result['page_errors'])}")
            for error in result['page_errors'][:3]:
                print(f"    - {error[:100]}")
        
        if 'note' in result:
            print(f"  Note: {result['note']}")
    
    # Save detailed results to JSON
    with open('test_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    print("\n" + "=" * 60)
    print(f"Screenshots saved to: screenshots/")
    print(f"Detailed results saved to: test_results.json")
    print("=" * 60)
    
    # Overall status
    passed = sum(1 for r in results if r['status'] == 'PASS')
    failed = sum(1 for r in results if r['status'] == 'FAIL')
    skipped = sum(1 for r in results if r['status'] == 'SKIP')
    
    print(f"\nOverall: {passed} passed, {failed} failed, {skipped} skipped")
    
    return results

if __name__ == "__main__":
    asyncio.run(main())
