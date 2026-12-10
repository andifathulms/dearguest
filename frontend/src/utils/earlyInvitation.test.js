import { test } from 'node:test'
import assert from 'node:assert/strict'
import { guestPath, invitationPath, parseInvitationUrl } from './earlyInvitation.js'

test('invitation addresses are recognised', () => {
  assert.deepEqual(parseInvitationUrl('/rina-dimas', ''), { slug: 'rina-dimas', code: '', variant: '' })
  assert.deepEqual(parseInvitationUrl('/rina-dimas/AB12CD/', '?to=x'), { slug: 'rina-dimas', code: 'AB12CD', variant: '' })
  assert.deepEqual(parseInvitationUrl('/demo-sage', '?variant=kristen&g=QQQQ'), { slug: 'demo-sage', code: 'QQQQ', variant: 'kristen' })
})

test('app routes, previews and odd shapes are not invitations', () => {
  for (const path of ['/', '/tema', '/tema/sage', '/blog/x', '/dashboard', '/dashboard/x/edit', '/my',
    '/penerima/tok', '/backoffice/voucher', '/register', '/a/b/c', '/x/no!', '/x/AB', '/rina-dimas/photobooth'])
    assert.equal(parseInvitationUrl(path, ''), null, path)
  assert.equal(parseInvitationUrl('/rina-dimas', '?preview=1'), null)
  assert.equal(parseInvitationUrl('/rina-dimas', '?g=bad code'), null)
})

test('the page and the early request build the same paths', () => {
  assert.equal(invitationPath('a'), '/invitations/a/')
  assert.equal(invitationPath('a', { code: 'AB12' }), '/invitations/a/?g=AB12')
  assert.equal(invitationPath('a', { variant: 'kristen', code: 'AB12' }), '/invitations/a/?variant=kristen&g=AB12')
  assert.equal(guestPath('a', 'AB12'), '/invitations/a/guest/AB12/')
})
