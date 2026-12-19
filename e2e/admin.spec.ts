import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require('../backend/node_modules/sharp');

function istDate(offsetDays = 0) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(
    new Date(Date.now() + offsetDays * 86400000),
  );
}

function getMeta(): { origin: string; apiOrigin: string; adminCode: string } {
  return JSON.parse(readFileSync(join(tmpdir(), 'moveon-pw-meta.json'), 'utf8'));
}

async function mockTurnstile(page: Page) {
  await page.route('https://challenges.cloudflare.com/**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: `window.turnstile = {
        render: function(_el, params) {
          setTimeout(function() { params.callback('e2e-turnstile-token'); }, 0);
          return 'pw-turnstile-id';
        },
        remove: function() {}
      };`,
    });
  });
}

async function adminLogin(page: Page, username: string, code: string) {
  await page.goto('/admin');
  await page.locator('input[name="name"]').fill(username);
  await page.locator('input[name="password"]').fill(code);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.locator('#page-heading')).toBeVisible();
}

test.describe.serial('Moveon Admin & Marketplace E2E', () => {
  let vehicleId = '';
  let bookingRef = '';

  test('1. Owner submits with custom grouped equipment -> Admin approves, prices (25%), publishes -> Public vehicle hides owner info & shows next available date', async ({
    page,
  }) => {
    const meta = getMeta();
    const tinyJpg = await sharp({
      create: { width: 480, height: 320, channels: 3, background: '#174c3c' },
    })
      .jpeg()
      .toBuffer();

    await mockTurnstile(page);

    // Seed one custom equipment item under 'electrical' group first via Super Admin login so wizard verifies grouping
    await adminLogin(page, 'review', meta.adminCode);
    await page.getByRole('button', { name: 'Categories & Equipment' }).click();
    await page.getByRole('button', { name: 'Add' }).click();
    await page.locator('input[name="name"]').fill('induction_hob');
    await page.locator('input[name="label"]').fill('Induction Hob');
    await page.locator('select[name="group"]').selectOption('electrical');
    await page.locator('input[name="position"]').fill('1');
    await page.locator('select[name="visible"]').selectOption('yes');
    await page.locator('select[name="status"]').selectOption('active');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Saved')).toBeVisible();

    // Sign out admin so Owner flow starts fresh
    await page.getByRole('button', { name: 'Sign out' }).click();

    // Owner submits /list-vehicle
    await page.goto('/list-vehicle');
    await expect(page.getByRole('heading', { name: 'Owner Information' })).toBeVisible();

    // Step 1: Owner
    await page.locator('input[name="owner.full_name"]').fill('Vikram Foods');
    await page.locator('select[name="owner.owner_type"]').selectOption('individual');
    await page.locator('input[name="owner.mobile"]').fill('+919840012345');
    await page.locator('input[name="owner.whatsapp"]').fill('+919840012345');
    await page.locator('input[name="owner.email"]').fill('vikram-owner@example.com');
    await page.locator('select[name="owner.contact_preference"]').selectOption('phone');
    await page.locator('[name="owner.address"]').fill('42 Guindy Estate');
    await page.locator('select[name="owner.state"]').selectOption('Tamil Nadu');
    await page.locator('input[name="owner.city"]').fill('Chennai');
    await page.locator('input[name="owner.pin"]').fill('600032');
    await page.getByRole('button', { name: /Next Step/ }).click();

    // Step 2: Vehicle & size
    await page.locator('input[name="vehicle.title"]').fill('E2E Culinary Truck');
    await page.locator('select[name="vehicle.category"]').selectOption('truck');
    await page.locator('select[name="vehicle.condition"]').selectOption('excellent');
    await page.locator('textarea[name="vehicle.summary"]').fill('Custom built stainless steel food truck for events.');
    await page
      .locator('textarea[name="vehicle.description"]')
      .fill('Commercial mobile kitchen ready for daily rentals, weddings, and corporate popups across Chennai.');
    await page.locator('select[name="vehicle.ownership"]').selectOption('self');
    await page.locator('input[name="vehicle.registration_applicable"][value="no"]').check();
    await page.locator('input[name="vehicle.operational"][value="yes"]').check();
    await page.locator('input[name="vehicle.length"]').fill('14');
    await page.locator('input[name="vehicle.width"]').fill('7');
    await page.locator('input[name="vehicle.height"]').fill('8');
    await page.locator('select[name="vehicle.dimension_unit"]').selectOption('ft');
    await page.getByRole('button', { name: /Next Step/ }).click();

    // Step 3: Equipment & utilities (verify custom equipment 'Induction Hob' sits directly under 'Electrical' heading!)
    const equipFieldset = page.locator('div[data-path="vehicle.equipment"] fieldset');
    await expect(equipFieldset.locator('strong', { hasText: 'Electrical' })).toBeVisible();
    await expect(page.getByLabel('Induction Hob')).toBeVisible();
    await page.getByLabel('Induction Hob').check();
    await page.locator('input[name="vehicle.exclusions"][value="no"]').check();
    await page.locator('input[name="vehicle.electrical"][value="no"]').check();
    await page.locator('input[name="vehicle.fresh_tank"][value="no"]').check();
    await page.locator('input[name="vehicle.waste_tank"][value="no"]').check();
    await page.locator('input[name="vehicle.external_water"][value="yes"]').check();
    await page.getByRole('button', { name: /Next Step/ }).click();

    // Step 4: Price & availability (Owner rate ₹8,000, deposit ₹5,000, max duration 5 days)
    await page.locator('input[name="rates.daily"]').fill('8000');
    await page.locator('input[name="vehicle.deposit_paise"]').fill('5000');
    await page.locator('input[name="vehicle.negotiable"][value="no"]').check();
    await page.locator('input[name="vehicle.min_duration"]').fill('1');
    await page.locator('select[name="vehicle.min_unit"]').selectOption('days');
    await page.locator('input[name="vehicle.max_duration"]').fill('5');
    await page.locator('select[name="vehicle.max_unit"]').selectOption('days');
    await page.locator('select[name="vehicle.taxes"]').selectOption('excluded');
    await page.locator('input[name="vehicle.city"]').fill('Chennai');
    await page.locator('input[name="vehicle.pin"]').fill('600032');
    await page.locator('[name="vehicle.pickup_address"]').fill('Private Yard Guindy');
    await page.locator('select[name="vehicle.availability"]').selectOption('now');
    await page.locator('input[name="vehicle.preferred_periods"][value="daily"]').check();
    await page.locator('input[name="vehicle.event_use"][value="yes"]').check();
    await page.locator('input[name="vehicle.business_use"][value="yes"]').check();
    await page.locator('input[name="vehicle.pickup"][value="yes"]').check();
    await page.locator('input[name="vehicle.delivery"][value="no"]').check();
    await page.getByRole('button', { name: /Next Step/ }).click();

    // Step 5: Photos & documents (upload 3 photos)
    const photoInput = page.locator('input[type="file"]').first();
    await photoInput.setInputFiles([
      { name: 'truck1.jpg', mimeType: 'image/jpeg', buffer: tinyJpg },
      { name: 'truck2.jpg', mimeType: 'image/jpeg', buffer: tinyJpg },
      { name: 'truck3.jpg', mimeType: 'image/jpeg', buffer: tinyJpg },
    ]);
    await expect(page.getByText('Ready · Cover photo')).toBeVisible();
    await expect(page.locator('text=Ready')).toHaveCount(3);
    await page.getByRole('button', { name: /Review listing/ }).click();

    // Step 6: Review, Defects already defaulted/Step 6 check? Step 5 -> Review? Wait: model has 6 steps if defects was on step 6 or step 5 — wait let's check defects on Step 6 or if we hit Submit!
    // Check if 'Known damage or defects' or Declarations appears
    await page.locator('textarea[name="vehicle.defects"]').fill('None');
    await page.locator('input[name="vehicle.inspection"][value="no"]').check();
    // Wait: Review step is Step 6 ('Review & submit') OR Inspection was Step 6 in 7 pages? No, Inspection is Step 5 in Listing! Check Review button
    if (await page.locator('input[name="consents.terms"]').isVisible()) {
      await page.locator('input[name="consents.terms"]').check();
      await page.locator('input[name="consents.privacy"]').check();
      await page.locator('input[name="consents.accuracy_authority"]').check();
      await page.locator('input[name="consents.contact"]').check();
      await page.getByRole('button', { name: /Submit Vehicle for Verification/ }).click();
    } else {
      await page.getByRole('button', { name: /Next Step|Review/ }).click();
    }
    await expect(page.getByText(/Vehicle submitted for review/i)).toBeVisible();
    const refText = await page.locator('.lv-success strong').textContent();
    expect(refText).toMatch(/^MOV-LST-/);

    // Admin reviews, prices (+25% commission -> ₹10,000), approves photos & publishes
    await adminLogin(page, 'review', meta.adminCode);
    await page.getByRole('button', { name: 'Vehicle Listings' }).click();
    await page.locator('.rq-row', { hasText: 'E2E Culinary Truck' }).getByRole('button', { name: /Open request/ }).click();
    await page.getByRole('button', { name: 'Start review', exact: true }).click();
    await page.getByRole('button', { name: 'Approve', exact: true }).click();

    await page.getByRole('button', { name: 'Pricing', exact: true }).click();
    await page.locator('input[aria-label="daily commission"]').fill('25');
    await expect(page.getByText('₹10,000')).toBeVisible();
    await page.getByLabel('Pricing reason').fill('Approved 25% standard commission');
    await page.getByRole('button', { name: 'Save pricing', exact: true }).click();

    await page.getByRole('button', { name: 'Details', exact: true }).click();
    const photoBoxes = page.locator('section', { hasText: 'Vehicle photos' }).locator('input[type="checkbox"]');
    const boxCount = await photoBoxes.count();
    for (let i = 0; i < boxCount; i++) {
      await photoBoxes.nth(i).check();
    }
    await page.getByRole('button', { name: 'Publish', exact: true }).click();
    await expect(page.locator('h2 .rq-chip', { hasText: 'Published' })).toBeVisible();

    // Public Browse & VehicleDetailsPage verify public fields ONLY (no owner phone/email/₹8,000/commission)
    await page.goto('/browse');
    await expect(page.getByText('E2E Culinary Truck')).toBeVisible();
    const detailsLink = page.locator('article', { hasText: 'E2E Culinary Truck' }).getByRole('link', { name: 'View Details' });
    const href = await detailsLink.getAttribute('href');
    expect(href).toBeTruthy();
    vehicleId = href!.split('/').pop()!;
    await detailsLink.click();
    await expect(page.getByRole('heading', { name: 'E2E Culinary Truck' })).toBeVisible();
    await expect(page.getByText('₹10,000', { exact: true }).first()).toBeVisible();
    const bodyText = await page.locator('main').textContent();
    expect(bodyText).not.toContain('vikram-owner@example.com');
    expect(bodyText).not.toContain('9840012345');
    expect(bodyText).not.toContain('₹8,000');
  });

  test('2. Full rental & Section 12 finance math (₹8,000 owner, 25% commission, ₹1,000 delivery, ₹5,000 deposit, ₹4,000 advance -> ₹11,000 total, ₹7,000 balance, ₹2,000 commission, ₹8,000 payout)', async ({
    page,
  }) => {
    const meta = getMeta();
    const proofJpg = await sharp({
      create: { width: 120, height: 120, channels: 3, background: '#f28c45' },
    })
      .jpeg()
      .toBuffer();

    await mockTurnstile(page);

    // Public vehicle enquiry -> MOV-ENQ-000001
    await page.goto('/vehicles/' + vehicleId);
    const tomorrow = istDate(1);
    await page.locator('select[name="period"]').selectOption('daily');
    await page.locator('input[name="start"]').fill(tomorrow);
    await page.locator('input[name="end"]').fill(tomorrow);
    await page.locator('input[name="name"]').fill('Karan Catering');
    await page.locator('input[name="phone"]').fill('9840055566');
    await page.locator('input[name="consent"]').check();
    await page.getByRole('button', { name: /Enquire Now/i }).click();
    await expect(page.getByText(/MOV-ENQ-000001/)).toBeVisible();

    // Admin converts enquiry -> booking & confirms
    await adminLogin(page, 'review', meta.adminCode);
    await page.getByRole('button', { name: 'Customer Enquiries' }).click();
    await page.locator('.rq-row', { hasText: 'MOV-ENQ-000001' }).getByRole('button', { name: 'Open' }).click();
    await page.getByRole('button', { name: 'Convert to booking' }).click();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('h2 .rq-chip', { hasText: 'Draft' })).toBeVisible();
    bookingRef = (await page.locator('.rq-box h2').first().textContent())?.match(/MOV-BKG-\d+/)?.[0] || '';
    expect(bookingRef).toMatch(/^MOV-BKG-/);

    await page.getByRole('button', { name: 'Confirm', exact: true }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.locator('h2 .rq-chip', { hasText: 'Confirmed' })).toBeVisible();

    // Check public page shows Unavailable today after reserving today OR verify tomorrow/next available when blocked today via Calendar
    await page.getByRole('button', { name: 'Check availability' }).click();
    const todayStr = istDate(0);
    await page.getByRole('button', { name: 'Block dates' }).click();
    await page.locator('select[name="listing_id"]').selectOption(vehicleId);
    await page.locator('select[name="kind"]').selectOption('owner');
    await page.locator('input[name="start"]').fill(todayStr);
    await page.locator('input[name="end"]').fill(todayStr);
    await page.locator('[name="reason"]').fill('Pre-rental prep');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.locator('#admin-sidebar').getByRole('button', { name: 'Bookings', exact: true }).click();
    await page.locator('.rq-row', { hasText: bookingRef }).getByRole('button', { name: 'Open' }).click();

    // Verify public /vehicles/:id shows next available date when unavailable today (after tomorrow ends: today+2) without booking details
    const checkPage = await page.context().newPage();
    await checkPage.goto('/vehicles/' + vehicleId);
    await expect(checkPage.getByText(/Unavailable today · Next available/).first()).toBeVisible();
    const pubContent = await checkPage.locator('main').textContent();
    expect(pubContent).not.toContain('Karan Catering');
    expect(pubContent).not.toContain(bookingRef);
    await checkPage.close();

    // Record Moveon delivery charge ₹1,000
    await page.getByRole('button', { name: 'Record transaction' }).click();
    await page.locator('select[name="kind"]').selectOption('charge');
    await page.locator('input[name="amount"]').fill('1000');
    await page.locator('input[name="payer"]').fill('Karan Catering');
    await page.locator('select[name="beneficiary"]').selectOption('moveon');
    await page.locator('select[name="type"]').selectOption('delivery');
    await page.locator('[name="reason"]').fill('Moveon delivery charge');
    await page.getByRole('button', { name: 'Save' }).click();

    // Record Deposit ₹5,000
    await page.getByRole('button', { name: 'Record transaction' }).click();
    await page.locator('select[name="kind"]').selectOption('deposit');
    await page.locator('input[name="amount"]').fill('5000');
    await page.locator('input[name="payer"]').fill('Karan Catering');
    await page.locator('input[name="recipient"]').fill('Moveon');
    await page.locator('input[name="method"]').fill('UPI');
    await page.locator('input[name="transaction"]').fill('DEP-E2E-1');
    await page.locator('input[name="holder"]').fill('Moveon');
    await page.locator('select[name="status"]').selectOption('received');
    await page.locator('[name="reason"]').fill('Security deposit collected');
    await page.getByRole('button', { name: 'Save' }).click();

    // Record Advance ₹4,000
    await page.getByRole('button', { name: 'Record transaction' }).click();
    await page.locator('select[name="kind"]').selectOption('advance');
    await page.locator('input[name="amount"]').fill('4000');
    await page.locator('input[name="payer"]').fill('Karan Catering');
    await page.locator('input[name="recipient"]').fill('Moveon');
    await page.locator('input[name="method"]').fill('UPI');
    await page.locator('input[name="transaction"]').fill('ADV-E2E-1');
    await page.locator('select[name="status"]').selectOption('received');
    await page.locator('[name="reason"]').fill('Initial advance');
    await page.getByRole('button', { name: 'Save' }).click();

    // Verify Summary + DL: Paid ₹4,000 · Balance ₹7,000 · Commission ₹2,000 · Due ₹11,000 · Owner Payable ₹8,000
    const summary = page.getByRole('region', { name: 'Booking and financial summary' });
    await expect(summary).toContainText('₹4,000 paid · ₹7,000 due');
    await expect(summary).toContainText('₹2,000 comm · ₹8,000 owner');
    await expect(page.locator('dl').first()).toContainText('₹11,000');

    // Record Balance ₹7,000
    await page.getByRole('button', { name: 'Record transaction' }).click();
    await page.locator('select[name="kind"]').selectOption('balance');
    await page.locator('input[name="amount"]').fill('7000');
    await page.locator('input[name="payer"]').fill('Karan Catering');
    await page.locator('input[name="recipient"]').fill('Moveon');
    await page.locator('input[name="method"]').fill('UPI');
    await page.locator('input[name="transaction"]').fill('BAL-E2E-1');
    await page.locator('select[name="status"]').selectOption('received');
    await page.locator('[name="reason"]').fill('Final rental + delivery balance');
    await page.getByRole('button', { name: 'Save' }).click();

    await expect(summary).toContainText('₹11,000 paid · ₹0 due');

    // Mark Agreement not required + Handover + Return
    await page.getByRole('button', { name: 'Agreement' }).click();
    await page.locator('input[name="exempt"]').check();
    await page.getByRole('button', { name: 'Save' }).click();

    await page.getByRole('button', { name: 'Handover', exact: true }).click();
    await page.locator('[name="notes"]').fill('Handed over clean with tools');
    await page.locator('input[name="file"]').setInputFiles({
      name: 'handover.jpg',
      mimeType: 'image/jpeg',
      buffer: proofJpg,
    });
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.locator('h2 .rq-chip', { hasText: 'Active' })).toBeVisible();

    await page.getByRole('button', { name: 'Return', exact: true }).click();
    await page.locator('[name="notes"]').fill('Returned clean, zero damage');
    await page.locator('input[name="file"]').setInputFiles({
      name: 'return.jpg',
      mimeType: 'image/jpeg',
      buffer: proofJpg,
    });
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.locator('h2 .rq-chip', { hasText: 'Completed' })).toBeVisible();

    // Deposit refund ₹5,000 + Payout ₹8,000
    await page.getByRole('button', { name: 'Record transaction' }).click();
    await page.locator('select[name="kind"]').selectOption('deposit_refund');
    const depVal = await page
      .locator('select[name="original"] option')
      .filter({ hasText: 'deposit' })
      .first()
      .getAttribute('value');
    if (depVal) await page.locator('select[name="original"]').selectOption(depVal);
    await page.locator('input[name="amount"]').fill('5000');
    await page.locator('input[name="payer"]').fill('Moveon');
    await page.locator('input[name="recipient"]').fill('Karan Catering');
    await page.locator('input[name="method"]').fill('Bank');
    await page.locator('input[name="transaction"]').fill('DEPREF-E2E-1');
    await page.locator('[name="reason"]').fill('Deposit refunded cleanly');
    await page.getByRole('button', { name: 'Save' }).click();

    await page.getByRole('button', { name: 'Record transaction' }).click();
    await page.locator('select[name="kind"]').selectOption('payout');
    await page.locator('input[name="amount"]').fill('8000');
    await page.locator('input[name="payer"]').fill('Moveon');
    await page.locator('input[name="recipient"]').fill('Vikram Foods');
    await page.locator('input[name="method"]').fill('Bank');
    await page.locator('input[name="transaction"]').fill('OUT-E2E-1');
    await page.locator('select[name="status"]').selectOption('paid');
    await page.locator('[name="reason"]').fill('Owner payout completed');
    await page.getByRole('button', { name: 'Save' }).click();

    await expect(summary).toContainText('₹8,000 paid · ₹0 held');
  });

  test('3. Secondary Admin without finance never sees owner amount or commission in API responses or on screen', async ({
    page,
  }) => {
    const meta = getMeta();
    // Super Admin creates Secondary Admin without finance/pricing/recordFinance/documents
    await adminLogin(page, 'review', meta.adminCode);
    await page.getByRole('button', { name: 'Admin Users & Roles' }).click();
    await page.getByRole('button', { name: 'Add' }).click();
    await page.locator('input[name="name"]').fill('sec_e2e');
    await page.getByRole('button', { name: 'Save' }).click();
    const statusBox = page.locator('[role="status"]', { hasText: 'Copy this local login code' });
    await expect(statusBox).toBeVisible();
    const msg = (await statusBox.textContent()) || '';
    const secCode = msg.split(' ').pop()!.trim();
    expect(secCode.length).toBeGreaterThan(10);

    await page.getByRole('button', { name: 'Sign out' }).click();

    // Monitor all /api/admin/ responses while Secondary Admin browses
    const apiBodies: string[] = [];
    page.on('response', async (res) => {
      if (res.url().includes('/api/admin/') && res.headers()['content-type']?.includes('json')) {
        try {
          apiBodies.push(await res.text());
        } catch {
          // ignore
        }
      }
    });

    await adminLogin(page, 'sec_e2e', secCode);
    await page.getByRole('button', { name: 'Bookings' }).click();
    await page.locator('.rq-row', { hasText: bookingRef }).getByRole('button', { name: 'Open' }).click();
    const bookingText = (await page.locator('main').textContent()) || '';
    expect(bookingText).not.toContain('₹8,000');
    expect(bookingText).not.toContain('₹2,000');
    expect(bookingText).not.toContain('Commission & Owner Payable');

    await page.getByRole('button', { name: 'Vehicle Listings' }).click();
    await page.locator('.rq-row', { hasText: 'E2E Culinary Truck' }).getByRole('button', { name: /Open request/ }).click();
    const reqText = (await page.locator('main').textContent()) || '';
    expect(reqText).not.toContain('₹8,000');
    expect(reqText).not.toContain('25%');

    await page.getByRole('button', { name: 'Owners' }).click();
    await page.locator('.rq-row', { hasText: 'Vikram Foods' }).getByRole('button', { name: 'Open' }).click();
    const ownerText = (await page.locator('main').textContent()) || '';
    expect(ownerText).not.toContain('₹8,000');
    expect(ownerText).not.toContain('₹2,000');

    for (const raw of apiBodies) {
      expect(raw).not.toContain('"owner_paise"');
      expect(raw).not.toContain('"unitOwner"');
      expect(raw).not.toContain('"commission"');
      expect(raw).not.toContain('"payable"');
      expect(raw).not.toContain('"payout"');
      expect(raw).not.toMatch(/"owner"\s*:\s*\d|"(unitOwner|commission|rule|payable|payout)"\s*:/);
    }
  });

  test('4. Main admin screens render cleanly at 375 px mobile viewport with zero horizontal overflow', async ({
    page,
  }) => {
    const meta = getMeta();
    const pageErrors: string[] = [];
    page.on('pageerror', (e) => pageErrors.push(e.message));

    await page.setViewportSize({ width: 375, height: 812 });
    await adminLogin(page, 'review', meta.adminCode);

    const tabs = [
      'Dashboard',
      'Vehicle Listings',
      'Customer Enquiries',
      'Bookings',
      'Owners',
      'Customers',
      'Availability Calendar',
      'Notifications',
      'Settings',
    ];
    for (const label of tabs) {
      await page.getByRole('button', { name: 'Open admin menu' }).click();
      await page
        .getByRole('navigation', { name: 'Admin Navigation' })
        .getByRole('button', { name: new RegExp(`^${label}(?:\\s+\\d+\\s+unread)?$`) })
        .click();
      await expect(page.locator('#page-heading')).toHaveText(label);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, label + ' overflows horizontally at 375px').toBeLessThanOrEqual(1);
    }
    expect(pageErrors).toEqual([]);
  });
});
