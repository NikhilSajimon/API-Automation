const {test, expect} = require('@playwright/test');

test.describe('Flight booking API', () => {
    test('user can register, login, search, book and pay', async({request}) => {
        
        // health check
        const health = await request.get('/api/health');
        expect(health.ok()).toBeTruthy();

        const uniq = Date.now();
        const email = `api-user-${uniq}@example.com`;
        const password = 'StrongPass123!';
        const name = 'API Test User';

        //register
        const registRes = await request.post('/api/auth/register', {
            data:{ name, email, password},
        });

        expect(registRes.status(), 'register stats').toBe(201);
        const registerBody = await registRes.json();
        expect(registerBody.token).toBeTruthy()

        //login
        const loginRes = await request.post('/api/auth/login', {data: {email, password}});
        expect(loginRes.ok(), 'login ok').toBeTruthy();
        const loginBody = await loginRes.json();
        // console.log(loginBody);
        const authToken = loginBody.token;
        // console.log(authToken);
        expect(authToken).toBeTruthy();
        const authHeaders = {Authorisation: `Bearer ${authToken}`};

        //search flights
        


        

    });
});