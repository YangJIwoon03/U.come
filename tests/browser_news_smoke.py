"""Run manually: python tests/browser_news_smoke.py. Browser interception uses local files; no live Guardian requests."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import json
import sys
ROOT=Path(__file__).resolve().parents[1]
SITE=ROOT/'dist/site'

def run():
    sys.path.insert(0,str(ROOT))
    from scripts import build_static_site
    build_static_site.build_site(news_api_url='https://bbewoaqalroekqywnuqc.supabase.co/functions/v1/guardian-news')
    errors=[];requests=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':1300,'height':900},locale='ko-KR')
        page.on('pageerror',lambda e:errors.append(str(e)))
        def route(rt):
            u=rt.request.url
            path=urlparse(u).path
            if u.startswith('https://epl.example/U.come/'):
                sub=path.removeprefix('/U.come/') or 'index.html'
                file=(SITE/sub).resolve()
                if not file.is_relative_to(SITE.resolve()) or not file.is_file():
                    rt.fulfill(status=404,body='Not found');return
                mime='text/javascript' if file.suffix=='.mjs' else 'application/json' if file.suffix=='.json' else 'text/css' if file.suffix=='.css' else 'text/html'
                rt.fulfill(status=200,body=file.read_bytes(),content_type=mime);return
            if u.startswith('https://bbewoaqalroekqywnuqc.supabase.co/functions/v1/guardian-news'):
                data=json.loads(rt.request.post_data);requests.append(data)
                if data['action']=='list':
                    from datetime import datetime,timedelta,timezone
                    boundary=datetime.now(timezone(timedelta(hours=9))).replace(hour=0,minute=0,second=0,microsecond=0)
                    iso=(boundary-timedelta(hours=2)).astimezone(timezone.utc).isoformat().replace('+00:00','Z')
                    stories=[{'id':f'world/2026/dec/25/story-{i}','webTitle':f'Test story {i}', 'webUrl':f'https://www.theguardian.com/world/2026/dec/25/story-{i}','webPublicationDate':iso,'sectionName':'World','type':'article'} for i in range(5)]
                    rt.fulfill(status=200,content_type='application/json',body=json.dumps({'items':stories,'fullTextApproved':False,'contextualAnalysisApproved':False}));return
                rt.fulfill(status=200,content_type='application/json',body=json.dumps({'item':{'id':data['id'],'fullTextApproved':False}}));return
            if 'api.dictionaryapi.dev' in u:
                word=path.split('/')[-1]
                rt.fulfill(status=200,content_type='application/json',body=json.dumps([{'word':word,'meanings':[{'partOfSpeech':'noun','definitions':[{'definition':'A mutual understanding or arrangement between parties.','example':'They reached an agreement.'}]}]}]));return
            if 'poweredbyguardianBLACK.png' in u:
                rt.fulfill(status=200,content_type='image/png',body=b'');return
            rt.fulfill(status=404,body='')
        page.route('**/*',route)
        page.goto('https://epl.example/U.come/',wait_until='domcontentloaded',timeout=30000)
        page.get_by_role('textbox',name='사용자 이름').fill('reader_smoke')
        page.get_by_role('button',name='이름으로 가입하기').click()
        page.get_by_role('button',name='Guardian 기사').click()
        page.wait_for_timeout(350)
        assert page.get_by_text('Test story 0').count()>=1,page.locator('body').inner_text()[-1200:]
        assert page.get_by_text('사전 기능 연습').count()>=1
        page.locator('#news-word-input').fill('agreement')
        page.locator('#news-word-form button').click()
        page.wait_for_timeout(150)
        assert page.get_by_text('A mutual understanding or arrangement between parties.').count()>=1
        page.get_by_role('button',name='☆ 이 의미를 암기노트에 저장').click()
        page.get_by_role('button',name='뉴스 단어').click()
        assert page.get_by_text('A mutual understanding or arrangement between parties.').count()>=1
        page.screenshot(path='/mnt/data/Ucome_News_reader_preview_v1.7.png',full_page=True)
        print('browser smoke PASS; gateway requests',requests,'JS errors',errors)
        assert not errors,errors
        browser.close()

if __name__=='__main__':run()
