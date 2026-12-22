import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { createTree, type Result, type TreeDoc } from '@kintree/core'
import { card, expect, expectNoHorizontalScroll, expectTouchTargets, openClan, openSampleTree, test } from './fixtures.ts'

// Xuất poster, xuất GEDCOM rồi nhập lại vào cuốn trống (change export-poster-gedcom).

const ok = <T extends object>(r: Result<T>) => {
  if (!r.ok) throw new Error(r.error)
  return r
}
const emptyDoc = (): TreeDoc => ok(createTree({ name: 'Cuốn nhập', region: 'north' }, () => crypto.randomUUID())).doc

async function menu(page: Page, item: string) {
  await page.getByRole('button', { name: 'Thêm', exact: true }).click()
  await page.getByRole('menuitem', { name: item }).click()
}

test.use({ viewport: { width: 1280, height: 800 } })

test('xuất GEDCOM rồi nhập vào cuốn trống: đủ người và còn sau khi tải lại', async ({ page, world, worlds }) => {
  await openSampleTree(page, world)
  const download = page.waitForEvent('download')
  await menu(page, 'Xuất GEDCOM')
  const file = await (await download).path()
  expect(await readFile(file, 'utf8')).toContain('0 TRLR')

  const target = await worlds.create(emptyDoc())
  const page2 = await page.context().browser()!.newPage({ viewport: { width: 1280, height: 800 } })
  await openClan(page2, target)
  await page2.getByRole('button', { name: /Cuốn nhập/ }).first().click()
  await page2.getByRole('button', { name: 'Nhập từ GEDCOM' }).click()
  const dialog = page2.getByRole('dialog', { name: 'Nhập từ GEDCOM' })
  await dialog.locator('input[type=file]').setInputFiles({ name: 'a.ged', mimeType: 'text/plain', buffer: await readFile(file) })
  await expect(dialog).toContainText('Sẽ nhập 7 người')
  const saved = page2.waitForResponse((r) => r.url().includes('/rpc/apply_tree_changes'))
  await dialog.getByRole('button', { name: 'Nhập', exact: true }).click()
  expect((await saved).ok()).toBe(true)
  await expect(card(page2, 'Nguyễn Văn Cháu')).toBeVisible()

  await page2.reload()
  await page2.getByRole('button', { name: new RegExp(target.clanName) }).click()
  await page2.getByRole('button', { name: /Cuốn nhập/ }).first().click()
  await expect(card(page2, 'Nguyễn Văn Cháu')).toBeVisible()
  await page2.close()
})

test('tệp không phải GEDCOM bị từ chối', async ({ page, worlds }) => {
  const w = await worlds.create(emptyDoc())
  await openClan(page, w)
  await page.getByRole('button', { name: /Cuốn nhập/ }).first().click()
  await page.getByRole('button', { name: 'Nhập từ GEDCOM' }).click()
  const dialog = page.getByRole('dialog', { name: 'Nhập từ GEDCOM' })
  await dialog.locator('input[type=file]').setInputFiles({ name: 'a.ged', mimeType: 'text/plain', buffer: Buffer.from('xin chào') })
  await expect(dialog).toContainText('không phải tệp GEDCOM')
  await expect(dialog.getByRole('button', { name: 'Nhập', exact: true })).toBeDisabled()
})

test('người xem tải được ảnh SVG của poster và mở hộp in', async ({ page, world }) => {
  await page.addInitScript(() => {
    // Hộp in thật sẽ chặn trình duyệt thử; chỉ ghi nhận là đã gọi.
    Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', {
      get() {
        return { addEventListener() {}, print: () => (window.top as unknown as { __printed?: number }).__printed = 1 }
      },
    })
  })
  await openSampleTree(page, world, world.viewer)
  await menu(page, 'Xuất poster (PDF)')
  const dialog = page.getByRole('dialog', { name: 'Xuất poster cây' })
  const download = page.waitForEvent('download')
  await dialog.getByRole('button', { name: 'Tải ảnh SVG' }).click()
  const svg = await readFile(await (await download).path(), 'utf8')
  expect(svg).toContain('Chi trưởng họ Nguyễn')
  expect(svg).toContain('Nguyễn Văn')
  await dialog.getByRole('button', { name: 'In hoặc lưu PDF' }).click()
  await expect.poll(() => page.evaluate(() => (window as unknown as { __printed?: number }).__printed)).toBe(1)
})

test('hộp xuất trên điện thoại: vùng chạm, không cuộn ngang', async ({ page, world }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openSampleTree(page, world)
  await menu(page, 'Xuất poster (PDF)')
  await expect(page.getByRole('dialog', { name: 'Xuất poster cây' })).toBeVisible()
  await expectNoHorizontalScroll(page)
  await expectTouchTargets(page)
})
