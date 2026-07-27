require('dotenv').config();

async function loginFlow(page) {
  await page.goto('/');
  await page.getByPlaceholder('Username').fill(process.env.SAUCE_USERNAME);
  await page.getByPlaceholder('Password').fill(process.env.SAUCE_PASSWORD);
  await page.getByRole('button', { name: 'Login' }).click();
}

module.exports = { loginFlow };
