// Event times are a property of the event, not of whoever is looking at it:
// the yoga session starts at 8:30am in Singapore whether you read the page in
// Singapore, Dhaka or Yangon. Left to the default, toLocaleString() uses the
// device's timezone — and a lot of our members carry phones still set to the
// timezone they moved from, which would quietly shift every event by hours
// and make someone miss it.
export const SG_TZ = 'Asia/Singapore'
