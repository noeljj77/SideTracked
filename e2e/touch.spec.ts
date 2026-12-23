import { expect, test } from '@playwright/test'
import { mockWikipedia } from './wikipedia'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

test('two fingers zoom the graph, even when one lands on a topic, without stepping', async ({
  page,
}) => {
  await mockWikipedia(page)
  await page.goto('/explore/Octopus')
  const squid = page.getByRole('link', { name: 'Go to Squid' })
  await expect(squid).toBeVisible()
  const node = squid.locator('circle').first()
  const before = await node.boundingBox()
  if (!before) throw new Error('Squid has no box')

  const touch = await page.context().newCDPSession(page)
  const at = { x: before.x + before.width / 2, y: before.y + before.height / 2 }
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', gap?: number) =>
    touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        gap === undefined
          ? []
          : [
              { ...at, id: 1 },
              { x: at.x - gap, y: at.y, id: 2 },
            ],
    })
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ ...at, id: 1 }],
  })
  await send('touchStart', 60)
  for (const gap of [75, 90, 105, 120]) await send('touchMove', gap)
  await send('touchEnd')

  await expect
    .poll(async () => ((await node.boundingBox())?.width ?? 0) / before.width)
    .toBeGreaterThan(1.7)
  await expect(page).toHaveURL(/\/explore\/Octopus$/)

  // One finger still taps through to a topic afterwards.
  await page.getByRole('button', { name: 'Reset view' }).tap()
  await page.waitForTimeout(1000) // the glide home
  await squid.tap()
  await expect(page).toHaveURL(/\/explore\/Squid$/)
})
