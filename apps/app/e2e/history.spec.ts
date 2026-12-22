import type { Page } from '@playwright/test'
import { card, expect, expectNoHorizontalScroll, expectTouchTargets, openSampleTree, test } from './fixtures.ts'

// Lịch sử thay đổi (change audit-log): sửa và gỡ qua giao diện, xem lại, khôi phục.

const saved = (page: Page) => page.waitForResponse((r) => r.url().includes('/rpc/apply_tree_changes'))

async function openHistory(page: Page) {
  await page.getByRole('button', { name: 'Thêm', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Lịch sử thay đổi' }).click()
  return page.getByRole('dialog', { name: 'Lịch sử thay đổi' })
}

test.describe('lịch sử thay đổi', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('quản trị thấy giá trị cũ/mới và khôi phục được', async ({ page, world }) => {
    await openSampleTree(page, world)
    await card(page, 'Nguyễn Văn An').click()
    await page.getByRole('button', { name: 'Sửa hồ sơ' }).click()
    await page.getByLabel('Họ tên').fill('Nguyễn Văn An Đổi')
    let done = saved(page)
    await page.getByRole('button', { name: 'Lưu hồ sơ' }).click()
    await done

    const dialog = await openHistory(page)
    const list = dialog.getByRole('list', { name: 'Danh sách thay đổi' })
    const row = list.getByRole('listitem').filter({ hasText: 'Sửa người: Nguyễn Văn An Đổi' })
    await expect(row).toContainText(world.admin.email)
    await expect(row).toContainText('Họ tên')
    done = saved(page)
    await row.getByRole('button', { name: 'Khôi phục giá trị cũ' }).click()
    await done
    await dialog.getByRole('button', { name: 'Tải lại' }).click()
    await expect(list.getByRole('listitem').first()).toContainText('Sửa người: Nguyễn Văn An')
    await dialog.getByRole('button', { name: 'Đóng', exact: true }).last().click()
    await expect(card(page, 'Nguyễn Văn An Đổi')).toHaveCount(0)
  })

  test('khôi phục người đã gỡ', async ({ page, world }) => {
    await openSampleTree(page, world)
    await card(page, 'Nguyễn Thị Hoa').click()
    await page.getByRole('button', { name: 'Gỡ người này' }).click()
    let done = saved(page)
    await page.getByRole('button', { name: 'Gỡ', exact: true }).click()
    await done
    await expect(card(page, 'Nguyễn Thị Hoa')).toHaveCount(0)

    const dialog = await openHistory(page)
    await dialog.getByRole('button', { name: 'Đã gỡ (1)' }).click()
    done = saved(page)
    await dialog.getByRole('button', { name: 'Khôi phục', exact: true }).click()
    await done
    await expect(dialog).toContainText('Chưa gỡ ai.')
    await dialog.getByRole('button', { name: 'Đóng', exact: true }).last().click()
    await expect(card(page, 'Nguyễn Thị Hoa')).toBeVisible()
  })

  test('người xem không có mục Lịch sử', async ({ page, world }) => {
    await openSampleTree(page, world, world.viewer)
    await page.getByRole('button', { name: 'Thêm', exact: true }).click()
    await expect(page.getByRole('menuitem', { name: 'Tải bản sao' })).toBeVisible()
    await expect(page.getByRole('menuitem', { name: 'Lịch sử thay đổi' })).toHaveCount(0)
  })
})

test('lịch sử trên điện thoại: vùng chạm, không cuộn ngang', async ({ page, world }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openSampleTree(page, world)
  const dialog = await openHistory(page)
  await expect(dialog.getByRole('list', { name: 'Danh sách thay đổi' })).toBeVisible()
  await expectNoHorizontalScroll(page)
  await expectTouchTargets(page)
})
