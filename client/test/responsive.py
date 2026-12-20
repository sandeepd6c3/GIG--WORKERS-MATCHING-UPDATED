from playwright.sync_api import sync_playwright
import os
base=os.environ.get('UI_TEST_URL','http://127.0.0.1:4183')
cats=[dict(_id=str(i),name=n,slug=n.lower(),description='Local '+n.lower()+' services for your home and business.',icon=icon) for i,(n,icon) in enumerate([('Electrical','Zap'),('Plumbing','Wrench'),('Cleaning','Sparkles'),('Carpentry','Hammer'),('Tutoring','BookOpen'),('Painting','Paintbrush'),('Moving','Truck'),('Computer repair','Monitor')])]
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
  page=ctx.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  for width in [320,390,768,1440]:
   page.set_viewport_size({'width':width,'height':844})
   for url,match in routes:
    page.goto(base+url,wait_until='domcontentloaded')
    page.locator('main').first.wait_for()
    page.get_by_role('heading').first.wait_for()
    page.wait_for_timeout(250)
    if not page.get_by_text(match,exact=False).count(): print('CHECK CONTENT',role,width,url,page.locator('main').first.inner_text()[:180])
    overflow=page.evaluate("() => [...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+2&&!e.closest('.data-table-wrap')&&getComputedStyle(e).position!=='absolute'}).slice(0,6).map(e=>[e.tagName,e.className.toString().slice(0,60),Math.round(e.getBoundingClientRect().right)])")
    if overflow: print('OVERFLOW',role,width,url,overflow)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (role,width,url)
    assert page.evaluate('document.querySelector(".nav-row").scrollWidth <= innerWidth + 1'), (role,width,url)
    if role=='guest' and url=='/' and width in [390,1440]: page.screenshot(path=f'/tmp/gigmatch-home-{width}.png',full_page=True)
    if role=='admin' and url=='/admin/users' and width==390: page.screenshot(path='/tmp/gigmatch-admin-390.png',full_page=True)
   if width==390 and role=='guest':
    page.goto(base); page.get_by_role('button',name='Open menu').click(); assert page.get_by_role('navigation',name='Mobile menu').is_visible();page.keyboard.press('Escape');assert not page.get_by_role('navigation',name='Mobile menu').count()
    page.get_by_role('textbox',name='Service or skill').fill('electrician');page.get_by_role('textbox',name='City or area').fill('Jaipur');page.get_by_role('button',name='Search',exact=True).click();page.wait_for_url('**/workers?**');page.get_by_text('94% match score').wait_for()
   if width==390 and role=='admin':
    page.goto(base+'/admin/users');page.get_by_label('Admin section').select_option('/admin/verification');page.wait_for_url('**/admin/verification');assert page.get_by_role('button',name='Approve listing').is_disabled();page.get_by_role('checkbox').check();assert page.get_by_role('button',name='Approve listing').is_enabled()
  print(role,'page errors:',errors)
  assert not errors
  ctx.close()
 browser.close()
