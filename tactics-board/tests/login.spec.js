import { test, expect } from '@playwright/test';

test('shows the CoachBoard sign-in screen', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Tactics Board');
  await expect(page.getByRole('heading', { name: 'CoachBoard' })).toBeVisible();
  await expect(page.getByLabel('Email address')).toBeVisible();
  await expect(page.getByLabel('Password')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
});

test('switches between sign-in and account creation', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: "Don't have an account? Sign up" }).click();

  await expect(page.getByRole('heading', { name: 'Create account' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Already have an account? Sign in' })).toBeVisible();
});