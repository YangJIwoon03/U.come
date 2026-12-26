"""Browser-level local mode and mocked cloud mode, without real Supabase credentials."""
from pathlib import Path
import json, copy, os
from playwright.sync_api import sync_playwright

URL=os.environ.get('EPL_TEST_URL','http://127.0.0.1:8000')
OUT=Path('/mnt/data')

def main():
  with sync_playwright() as p:
    browser=p.chromium.launch(headless=True,executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    errors=[]
    ctx=browser.new_context(viewport={'width':1370,'height':900})
    page=ctx.new_page()
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL,wait_until='networkidle')
    assert page.locator('#auth-form').count()==1,'local registration missing'
    page.locator('#name').fill('v15 local tester')
    page.locator('#auth-form button[type=submit]').click()
    page.wait_for_selector('[data-act="complete-new"]')
    assert page.get_by_text('로컬 시험 모드').count()>0
    assert page.get_by_text('난이도').count()>0
    page.locator('[data-act="star-sentence"]').first.click()
    page.locator('[data-act="nav"][data-val="notebookSentences"]').first.click()
    assert page.locator('.notebook-card').count()==1
    page.locator('[data-act="nav"][data-val="learn"]').first.click()
    for i in range(5):
      page.locator('[data-act="complete-new"]').first.click()
    page.wait_for_timeout(50)
    assert page.get_by_text('2차시 진행 중').count()>0
    page.screenshot(path=str(OUT/'epl_v15_learn.png'),full_page=True)
    page.locator('[data-act="nav"][data-val="collocation"]').first.click()
    assert page.locator('.graph').count()==1
    page.screenshot(path=str(OUT/'epl_v15_collocations.png'),full_page=True)
    assert not errors, 'JS errors: '+str(errors)
    ctx.close()

    # Cloud mode: mock the remote API and keep its state across independent browser contexts.
    db={}
    requests=[]
    def route_config(route):
      route.fulfill(status=200,content_type='application/json',body=json.dumps({
        'mode':'supabase','supabaseUrl':'https://demo.supabase.co',
        'publishableKey':'sb_publishable_test','apiFunction':'study-api'}))
    def route_api(route):
      payload=route.request.post_data_json
      requests.append(payload['action'])
      action=payload['action']
      name=payload.get('name','').strip().lower()
      status=200
      if action=='register':
        if name in db: status,body=409,{'error':'중복'}
        else:
          obj={'id':'123e4567-e89b-42d3-a456-426614174000','displayName':payload['name'],
             'currentSession':1,'assignments':{},'completedSentenceIds':[],
             'reviewedKeys':[], 'starredSentenceIds':[],'starredCollocationPhrases':[]}
          db[name]={'profile':obj,'revision':1}
          body=copy.deepcopy(db[name])
      elif action=='login':
        if name not in db:status,body=404,{'error':'없는 이름'}
        else:body=copy.deepcopy(db[name])
      elif action=='save':
        if name not in db:status,body=404,{'error':'없는 이름'}
        elif payload['revision']!=db[name]['revision']:
          status,body=409,{'error':'다른 기기 수정','code':'conflict'}
        else:
          db[name]['profile']=copy.deepcopy(payload['profile'])
          db[name]['revision']+=1
          body={'revision':db[name]['revision']}
      elif action=='collocation':
        target=payload['phrase']
        body={'phrase':target,'connections':[{'from':target,'direction':'left','word':'take',
              'to':'take responsibility','priority':1}] if target=='responsibility' else [],
              'definition':None}
      else:status,body=400,{'error':'bad action'}
      route.fulfill(status=status,content_type='application/json',body=json.dumps(body))

    def cloud_page():
      c=browser.new_context(viewport={'width':1370,'height':900})
      c.route('**/config.json',route_config)
      c.route('https://demo.supabase.co/functions/v1/study-api',route_api)
      pg=c.new_page();pg.on('pageerror',lambda e:errors.append(str(e)))
      pg.goto(URL,wait_until='networkidle')
      return c,pg

    ca,a=cloud_page()
    a.locator('#name').fill('remote example')
    a.locator('#auth-form button[type=submit]').click()
    a.wait_for_selector('[data-act="complete-new"]')
    a.wait_for_function("document.querySelector('#sync-status')?.textContent.includes('저장 완료')")
    a.locator('[data-act="star-sentence"]').first.click()
    a.wait_for_function("document.querySelector('#sync-status')?.textContent.includes('저장 완료')")
    assert len(db['remote example']['profile']['starredSentenceIds'])==1
    assert db['remote example']['revision']>=3
    a.screenshot(path=str(OUT/'epl_v15_cloud.png'),full_page=True)
    cb,b=cloud_page()
    b.locator('[data-act="auth-mode"][data-val="login"]').click()
    b.locator('#name').fill('remote example')
    b.locator('#auth-form button[type=submit]').click()
    b.wait_for_selector('[data-act="complete-new"]')
    b.locator('[data-act="nav"][data-val="notebookSentences"]').first.click()
    assert b.locator('.notebook-card').count()==1
    b.locator('[data-act="nav"][data-val="collocation"]').first.click()
    b.wait_for_function("document.querySelectorAll('.graph-label').length > 0")
    assert 'collocation' in requests
    # A changes the state; B's old revision must produce a visible conflict, not overwrite.
    a.locator('[data-act="star-sentence"]').first.click()
    a.wait_for_function("document.querySelector('#sync-status')?.textContent.includes('저장 완료')")
    b.locator('[data-act="nav"][data-val="learn"]').first.click()
    b.locator('[data-act="star-sentence"]').first.click()
    b.wait_for_function("document.querySelector('#sync-status')?.textContent.includes('수정 감지')",timeout=5000)
    assert db['remote example']['profile']['starredSentenceIds']==[], 'conflict incorrectly clobbered profile'
    assert not errors, 'JS errors: '+str(errors)
    ca.close();cb.close()
    browser.close()
    print('PASS browser: local profile, sentence learning, notebook, collocations, mock cloud register/login/sync/conflict')
    print('Remote actions:',requests)

if __name__=='__main__':main()
