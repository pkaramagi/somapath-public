import json
from pathlib import Path
from playwright.sync_api import sync_playwright
out = Path('docs/demo/job13')
workbook = json.loads((out / 'test-workbook.json').read_text(encoding='utf-8'))
saved = {'workbook': workbook, 'original': workbook, 'editedIds': [], 'reviewed': False}
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 1280, 'height': 1000}, device_scale_factor=1)
    # Test fixture only: production catalogue availability remains false.
    page.add_init_script('localStorage.setItem("somapath.country", "UG"); localStorage.setItem("somapath-s1-workbook-v2", ' + json.dumps(json.dumps(saved)) + ');')
    page.goto('http://127.0.0.1:5277', wait_until='networkidle')
    page.get_by_role('heading', name='Review and edit', exact=True).wait_for()
    page.get_by_role('article', name='Test role A', exact=True).wait_for()
    page.screenshot(path=str(out / 'review-1280.png'), full_page=True)
    page.get_by_role('switch', name='Show answers and scoring').check()
    page.get_by_text('Test listening criterion one.', exact=True).wait_for()
    page.screenshot(path=str(out / 'review-rubric-1280.png'), full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844})
    page.screenshot(path=str(out / 'review-390.png'), full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Review overflow at 390px'
    # Draw fixture PDF bytes with the app's real PdfPages preview; this intercept does not enable outcomes.
    def fixture_preview(route):
        kind = route.request.post_data_json.get('kind', 'student')
        route.fulfill(status=200, content_type='application/pdf', body=(out / ('test-speaking-' + kind + '.pdf')).read_bytes())
    page.route('**/api/workbooks/preview', fixture_preview)
    page.get_by_role('button', name='Continue to export', exact=True).click()
    page.get_by_role('button', name='Preview the student workbook', exact=True).click()
    page.get_by_role('img', name='Student workbook preview, page 1 of 1', exact=True).wait_for(timeout=60000)
    page.locator('section[aria-label="Student workbook preview"]').screenshot(path=str(out / 'card-grid-390.png'))
    page.set_viewport_size({'width': 1280, 'height': 1000})
    page.get_by_role('button', name='Hide preview of the student workbook', exact=True).click()
    page.get_by_role('button', name='Preview the student workbook', exact=True).click()
    page.get_by_role('img', name='Student workbook preview, page 1 of 1', exact=True).wait_for(timeout=60000)
    page.locator('section[aria-label="Student workbook preview"]').screenshot(path=str(out / 'card-grid-1280.png'))
    browser.close()
print('Captured Review, teacher rubric and fixture PDF at 1280 and 390px; no mobile overflow.')
