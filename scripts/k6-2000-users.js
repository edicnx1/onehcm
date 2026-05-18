// k6 load test — simulates 2000 concurrent SEEG portal users.
// Usage:
//   k6 run -u 2000 -d 5m -e BASE=http://localhost:5000 -e TOKEN=$JWT scripts/k6-2000-users.js
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const BASE  = __ENV.BASE  || 'http://localhost:5000';
const TOKEN = __ENV.TOKEN || '';
const headers = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};

const errors = new Rate('errors');

// Pre-fetched at boot to avoid one extra call per VU/iteration
const REFERENCE_EMPS = [8141, 5745, 5633, 5843, 5849, 5625];

export const options = {
  thresholds: {
    http_req_duration:        ['p(95)<250'],   // ms
    'http_req_duration{kind:cached}': ['p(95)<50'],
    errors:                   ['rate<0.01'],
  },
  scenarios: {
    portal: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '30s', target: 200 },
        { duration: '60s', target: 1000 },
        { duration: '60s', target: 2000 },
        { duration: '180s', target: 2000 },
        { duration: '30s', target: 0 },
      ],
    },
  },
};

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

export default function () {
  const r = Math.random();
  let res;
  if (r < 0.60) {
    res = http.get(`${BASE}/v1/periods`, { headers, tags: { kind: 'cached' } });
  } else if (r < 0.85) {
    res = http.get(`${BASE}/v1/employees?q=A&page=1&page_size=50`, { headers });
  } else if (r < 0.95) {
    const emp = pick(REFERENCE_EMPS);
    res = http.get(`${BASE}/v1/employees/${emp}/payslips?page=1&page_size=20`, { headers });
  } else {
    const emp = pick(REFERENCE_EMPS);
    const list = http.get(`${BASE}/v1/employees/${emp}/payslips?page=1&page_size=1`, { headers });
    if (list.status === 200) {
      const json = list.json();
      const id = json.items?.[0]?.payslip_id;
      if (id) res = http.get(`${BASE}/v1/payslips/${id}`, { headers });
    }
    res = res || list;
  }
  errors.add(!check(res, { 'status is 2xx': (r) => r.status >= 200 && r.status < 300 }));
  sleep(0.3 + Math.random() * 0.7);
}
