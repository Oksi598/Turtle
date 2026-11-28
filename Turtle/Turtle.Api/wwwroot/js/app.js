// Точка входу фронтенду: маршрути, шапка, профіль, сповіщення.
import { route, startRouter } from './router.js';
import { loadProfile } from './store.js';
import { initHeader } from './header.js';
import { initNotifications } from './notifications.js';
import { toast } from './ui.js';

import home from './pages/home.js';
import search from './pages/search.js';
import restaurant from './pages/restaurant.js';
import checkout from './pages/checkout.js';
import order from './pages/order.js';
import group from './pages/group.js';
import groupPay from './pages/groupPay.js';
import profile from './pages/profile.js';
import groups from './pages/groups.js';
import help from './pages/help.js';
import notFound from './pages/notFound.js';

route('/', home, { nav: 'home' });
route('/search', search, { nav: 'home' });
route('/r/:slug', restaurant, { nav: 'home' });
route('/checkout', checkout);
route('/orders/:id', order);
route('/g/:code', group, { nav: 'groups' });
route('/g/:code/pay', groupPay, { nav: 'groups' });
route('/profile', profile);
route('/groups', groups, { nav: 'groups' });
route('/help', help, { nav: 'help' });
route('*', notFound);

initHeader();
try {
  await loadProfile();
} catch (err) {
  toast(err.message, 'error');
}
initNotifications();
startRouter();
