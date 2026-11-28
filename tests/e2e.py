import sys
from playwright.sync_api import sync_playwright, expect

URL = 'http://localhost:4173'
SHOTS = '/home/claude/zenti/shots'
results = []

def check(name, fn):
    try:
        fn(); results.append((name, 'OK', ''))
    except Exception as e:
        results.append((name, 'FALLA', str(e).splitlines()[0][:200]))

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(URL); page.wait_for_load_state('networkidle')

    def t_redirect():
        expect(page).to_have_url(URL + '/bienvenida')
        page.screenshot(path=f'{SHOTS}/1_bienvenida.png')
    check('Primera visita redirige a la bienvenida', t_redirect)

    def t_onboarding():
        page.get_by_label('¿Cómo te llamamos?').fill('Ale')
        page.get_by_role('button', name='Empezar').click()
        for a in ['Salud', 'Energía', 'Foco']:
            page.get_by_role('button', name=a, exact=True).click()
        assert page.get_by_role('button', name='Descanso').is_disabled(), 'no limita a 3 áreas'
        page.get_by_role('button', name='Siguiente').click()
        page.get_by_label('La acción').fill('Tomar un vaso de agua')
        page.get_by_label('Después de…').fill('apagar la alarma')
        page.get_by_role('button', name='Siguiente').click()
        page.screenshot(path=f'{SHOTS}/2_instalar.png')
        page.get_by_role('button', name='Entrar a Zenti').click()
        expect(page).to_have_url(URL + '/')
    check('Onboarding completo y máximo 3 áreas', t_onboarding)

    def t_hoy():
        expect(page.get_by_role('heading', name='Buen día, Ale')).to_be_visible()
        expect(page.get_by_text('Tomar un vaso de agua')).to_be_visible()
        page.screenshot(path=f'{SHOTS}/3_hoy.png')
    check('Hoy muestra el saludo y la primera acción', t_hoy)

    def t_marcar():
        page.get_by_role('button', name='Tomar un vaso de agua').click()
        expect(page.get_by_text('1 de 1 hechas')).to_be_visible()
    check('Marcar una acción como hecha', t_marcar)

    def t_noche():
        page.get_by_role('link', name='Noche').click()
        page.get_by_label('Una cosa, aunque sea chica.').fill('Salí a caminar')
        page.get_by_role('button', name='Cansado').click()
        page.get_by_label('Acción 2', exact=True).fill('Caminar 10 minutos')
        page.get_by_label('Ancla de la acción 2').fill('terminar de almorzar')
        page.screenshot(path=f'{SHOTS}/4_noche.png')
        page.get_by_role('button', name='Listo, a descansar').click()
        expect(page).to_have_url(URL + '/')
    check('Cierre de noche guarda y vuelve a Hoy', t_noche)

    def t_semana():
        page.get_by_role('link', name='Semana').click()
        expect(page.get_by_role('heading', name='Tu semana')).to_be_visible()
        expect(page.get_by_text('1 de 7 días con al menos una acción')).to_be_visible()
        page.screenshot(path=f'{SHOTS}/5_semana.png')
    check('Semana cuenta el día con acción hecha', t_semana)

    def t_persist():
        page.reload(); page.wait_for_load_state('networkidle')
        expect(page).to_have_url(URL + '/semana')
        page.get_by_role('link', name='Hoy').click()
        expect(page.get_by_role('heading', name='Buen día, Ale')).to_be_visible()
        expect(page.get_by_text('1 de 1 hechas')).to_be_visible()
    check('Los datos sobreviven al recargar', t_persist)

    def t_offline():
        page.wait_for_function('navigator.serviceWorker.ready.then(r => !!r.active)')
        page.reload(); page.wait_for_load_state('networkidle')
        ctx.set_offline(True)
        page.reload(); page.wait_for_load_state('domcontentloaded')
        expect(page.get_by_role('heading', name='Buen día, Ale')).to_be_visible()
        page.screenshot(path=f'{SHOTS}/6_offline.png')
        ctx.set_offline(False)
    check('Funciona sin conexión', t_offline)

    def t_liviano():
        # Ayer cerraste cansado -> clima liviano: se simula guardando un plan de ayer
        page.evaluate('''async () => {
          const req = indexedDB.open('zenti');
          await new Promise(r => req.onsuccess = r);
          const db = req.result;
          const d = new Date(); d.setDate(d.getDate()-1);
          const z = n => String(n).padStart(2,'0');
          const key = `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`;
          const tx = db.transaction('plans','readwrite');
          tx.objectStore('plans').put({date:key, mood:'agotado', actions:[]});
          await new Promise(r => tx.oncomplete = r);
        }''')
        page.reload(); page.wait_for_load_state('networkidle')
        expect(page.get_by_text('Clima de hoy: día liviano')).to_be_visible()
    check('Clima liviano después de un día agotado', t_liviano)

    def t_manifest():
        m = page.evaluate("fetch('/manifest.webmanifest').then(r => r.json())")
        assert m['display'] == 'standalone' and m['name'] == 'Zenti'
        assert any(i.get('purpose') == 'maskable' for i in m['icons'])
    check('Manifest instalable (standalone, íconos, maskable)', t_manifest)

    def t_responsive():
        for w, h in [(320, 640), (390, 844), (768, 1024)]:
            page.set_viewport_size({'width': w, 'height': h})
            overflow = page.evaluate('document.documentElement.scrollWidth > window.innerWidth')
            assert not overflow, f'scroll horizontal a {w}px'
        page.set_viewport_size({'width': 390, 'height': 844})
    check('Sin scroll horizontal en 320, 390 y 768 px', t_responsive)

    check('Sin errores en la consola', lambda: (_ for _ in ()).throw(AssertionError(errors[0][:160])) if errors else None)

    browser.close()

for n, s, d in results:
    print(f'[{s}] {n}' + (f'  -> {d}' if d else ''))
sys.exit(1 if any(s == 'FALLA' for _, s, _ in results) else 0)
