import { expect, test } from '@playwright/test'
import { mockWikipedia } from './wikipedia'

test.beforeEach(async ({ page }) => {
  await mockWikipedia(page)
})

const gone = { contentType: 'text/html', body: '<!doctype html>' }

test('without a connection a new topic says so, and one already opened still reads', async ({
  page,
}) => {
  await page.goto('/explore/Octopus')
  await page.getByRole('link', { name: 'Go to Squid' }).click()
  await expect(page.getByText('Squid is a topic in the fake encyclopedia.').first()).toBeVisible()

  // Mocked answers would still arrive with the network off, so cut those as well.
  await page.context().setOffline(true)
  await page.unrouteAll()
  await page.goBack()
  await expect(page.getByText('Octopus is a topic in the fake encyclopedia.').first()).toBeVisible()

  await page.getByRole('link', { name: 'Go to Nautilus' }).click()
  await expect(page.getByText("Couldn't reach Wikipedia.").first()).toBeVisible({ timeout: 10_000 })
})

test('opening the map after a new release reloads the page once and then works', async ({
  page,
}) => {
  let old = true
  await page.route(/assets\/TrailMap-.*\.js/, (route) =>
    old ? route.fulfill(gone) : route.continue(),
  )
  await page.goto('/explore/Octopus')
  await expect(page.getByRole('link', { name: 'Go to Squid' })).toBeVisible()
  const reloaded = page.waitForEvent('load')
  await page.getByRole('button', { name: 'Map' }).click()
  await reloaded
  old = false
  await page.getByRole('button', { name: 'Map' }).click()
  await expect(page.getByRole('dialog', { name: 'Trail map' })).toBeVisible()
})

test('a map that cannot load leaves the rest of the app working', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('sidetracked-reloaded', String(Date.now())))
  await page.route(/assets\/TrailMap-.*\.js/, (route) => route.fulfill(gone))
  await page.goto('/explore/Octopus')
  await page.getByRole('button', { name: 'Map' }).click()
  await expect(page.getByText('open the map.')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('link', { name: 'Go to Squid' }).click()
  await expect(page).toHaveURL(/Squid$/)
})
