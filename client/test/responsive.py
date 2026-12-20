from playwright.sync_api import sync_playwright
import os
base=os.environ.get('UI_TEST_URL','http://127.0.0.1:4183')
slugs=['plumbing', 'electrical', 'cleaning', 'carpentry', 'appliances', 'tutoring', 'ac-service', 'refrigerator', 'washing-machine', 'water-purifier', 'painting', 'pest-control', 'salon', 'beauty', 'computer-support', 'mobile-repair', 'moving', 'gardening', 'photography', 'fitness']
cats=[dict(_id=str(i),name=slug.replace('-',' ').title(),slug=slug) for i,slug in enumerate(slugs)]
worker=dict(_id='worker1',name='Example Professional',title='Residential Electrician',categoryName='Electrical',category='Electrical',location='Jaipur, Rajasthan',hourlyRate=450,isVerified=True,isAvailable=True,rating=4.7,reviewsCount=4,completedJobs=12,skills=['Wiring','Repair','Installation'],bio='Residential and commercial electrical repair and installation.')
booking=dict(_id='b1',workerName=worker['name'],customerName='Example Customer',category='Electrical',date='2027-01-02',time='10:00',address='Example residential address, Jaipur',totalAmount=900,status='pending')
paths={'guest':[('/', 'Browse services'),('/workers','Worker directory'),('/categories','Service categories'),('/workers/worker1','Request booking'),('/login','Sign in'),('/register','Create an account')], 'customer':[('/my-bookings','My Bookings'),('/booking/worker1','Book Gig Worker'),('/profile','Profile')], 'worker':[('/worker/dashboard','Worker Dashboard'),('/worker/profile','Service profile'),('/worker/bookings','Booking'),('/worker/verification','Service profile review')], 'admin':[('/admin/dashboard','Platform Overview'),('/admin/users','User Management'),('/admin/verification','Pending profile reviews')]}
with sync_playwright() as p:
 browser=p.chromium.launch()
 for role, routes in paths.items():
  ctx=browser.new_context(viewport={'width':390,'height':844})
  user=dict(_id='test-user',name='Example User',email='example@example.invalid',role=role,**{k:v for k,v in worker.items() if k not in ('_id','name')})
  def handle(route):
   path=route.request.url.split('/api/v1')[-1].split('?')[0]
   data={'/auth/refresh':{'token':'fixture-only'},'/auth/me':user,'/categories':cats,'/workers':{'data':[worker]},'/workers/worker1':worker,'/matching/workers':{'matches':[{'worker':worker,'matchScore':94,'breakdown':{}}]},'/notifications':[],'/bookings/my-bookings':[booking],'/workers/verification':{'status':'pending'},'/admin/stats':{'totalUsers':4,'totalWorkers':2,'totalBookings':1,'revenue':0},'/admin/users':[dict(_id='012345678901234567890123',name='Example Admin',email='a.very.long.email.address@example.invalid',role='admin',isActive=True,createdAt='2026-12-12')],'/admin/verifications':[dict(_id='v1',workerName=worker['name'],category='Electrical',profile=dict(title=worker['title'],location=worker['location'],rate=450,experience=3,contactVerified=True,bio=worker['bio'],skills=worker['skills']))]}.get(path,[])
   if role=='guest' and path=='/auth/refresh': route.fulfill(status=401,json={'message':'Not authenticated'});return
   route.fulfill(json=data)
  ctx.route('**/api/v1/**',handle)
  ctx.route('https://**/*',lambda r:r.abort())
  ctx.route('https://api.bigdatacloud.net/data/reverse-geocode-client?**',lambda r:r.fulfill(json={'city':'Bhilwara','locality':'Bhilwara','countryCode':'IN'},headers={'Access-Control-Allow-Origin':'*'}))
  page=ctx.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  for width in [320,390,768,1440]:
   page.set_viewport_size({'width':width,'height':844})
   for url,match in routes:
    page.goto(base+url,wait_until='domcontentloaded')
    page.locator('main').first.wait_for()
    page.get_by_role('heading').first.wait_for()
    page.wait_for_timeout(250)
    assert page.get_by_text(match,exact=False).count(), (role,width,url,match)
    overflow=page.evaluate("() => [...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+2&&!e.closest('.data-table-wrap')&&getComputedStyle(e).position!=='absolute'}).slice(0,6).map(e=>[e.tagName,e.className.toString().slice(0,60),Math.round(e.getBoundingClientRect().right)])")
    assert not overflow, (role,width,url,overflow)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (role,width,url)
    assert page.evaluate('document.querySelector(".nav-row").scrollWidth <= innerWidth + 1'), (role,width,url)
    if role=='guest' and url=='/' and width in [390,1440]: page.screenshot(path=f'/tmp/gigmatch-home-{width}.png',full_page=True)
    if role=='admin' and url=='/admin/users' and width==390: page.screenshot(path='/tmp/gigmatch-admin-390.png',full_page=True)
   if width==390 and role=='guest':
    page.goto(base); page.get_by_role('button',name='Open menu').click(); assert page.get_by_role('navigation',name='Mobile menu').is_visible();page.keyboard.press('Escape');assert not page.get_by_role('navigation',name='Mobile menu').count()
    page.get_by_role('textbox',name='Service or skill').fill('electrician');page.get_by_role('textbox',name='City or area').fill('Jaipur');page.get_by_role('button',name='Search',exact=True).click();page.wait_for_url('**/workers?**');page.get_by_text('94% match score').wait_for()
    # Simulated GPS permission and provider response only: never query the live provider in CI.
    ctx.set_geolocation({'latitude':25.35,'longitude':74.63})
    ctx.grant_permissions(['geolocation'])
    page.goto(base);page.get_by_role('button',name='Use my location').click()
    page.get_by_role('textbox',name='City or area').wait_for()
    page.wait_for_function("document.querySelector('[aria-label=\"City or area\"]').value === 'Bhilwara'")
    page.get_by_text('Detected city: Bhilwara').wait_for()
    assert page.locator('.category-card').count()==20
    assert page.locator('.service-photo img').count()==20
    page.locator('.service-photo img').evaluate_all("images=>Promise.all(images.map(img=>{img.loading='eager';return img.decode()}))")
    page.get_by_role('button',name='Appliance care').click()
    assert page.locator('.category-card').count()==5
    page.get_by_role('button',name='All services').click()
    assert page.locator('.category-card').count()==20
    page.locator('.category-card').first.click()
    page.wait_for_url('**/workers?**')
    assert 'category=' in page.url and 'location=Bhilwara' in page.url
    page.get_by_role('button',name='Clear filters').click()
    page.wait_for_url('**/workers')
    page.goto(base)
    assert not page.locator('.hero-photo').count()
    page.locator('.gm-logo').evaluate_all("imgs=>Promise.all(imgs.map(img=>img.decode()))")
    assert page.locator('.gm-logo').count() >= 2
    ctx.set_geolocation({'latitude':26.9124,'longitude':75.7873,'accuracy':40})
    page.route('https://api.bigdatacloud.net/**',lambda r:r.abort())
    page.get_by_role('button',name='Use my location').click()
    page.get_by_text('Nearby city: Jaipur').wait_for(timeout=8000)
    assert page.get_by_label('City or area').input_value()=='Jaipur'
    page.get_by_label('City or area').fill('Ajmer')
    page.get_by_role('button',name='Search',exact=True).click()
    page.wait_for_url('**/workers?**')
    assert 'location=Ajmer' in page.url
    page.evaluate("sessionStorage.removeItem('gigmatch_service_city')")
    ctx.clear_permissions()
   if width==390 and role=='admin':
    page.goto(base+'/admin/users');page.get_by_role('combobox').select_option('/admin/verification');page.wait_for_url('**/admin/verification');assert page.get_by_role('button',name='Approve listing').is_disabled();page.get_by_role('checkbox').check();assert page.get_by_role('button',name='Approve listing').is_enabled()
  print(role,'page errors:',errors)
  assert not errors
  ctx.close()
 browser.close()
