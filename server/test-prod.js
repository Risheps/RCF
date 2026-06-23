async function test() {
  // Login first
  const loginRes = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'engineer', password: 'password123' })
  });
  const loginData = await loginRes.json();
  const token = loginData.accessToken;
  console.log("Logged in:", token ? "Yes" : "No");

  // Create entry
  const res = await fetch('http://localhost:5000/api/production', {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      date: '2026-06-11',
      shop_id: '1',
      product_id: '1',
      target_qty: '10',
      achieved_qty: '10',
      rejected_qty: '0'
    })
  });
  
  console.log("Status:", res.status);
  const text = await res.text();
  console.log("Response:", text);
}

test();
