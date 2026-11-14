export async function getUserSettings(client, userId) {
  const { rows } = await client.query(
    'SELECT theme, week_start, date_format, notifications_enabled, daily_summary_enabled, timezone FROM user_settings WHERE user_id = $1',
    [userId],
  );
  return rows[0] || {
    theme: 'system',
    week_start: 6,
    date_format: 'DD/MM/YYYY',
    notifications_enabled: false,
    daily_summary_enabled: false,
    timezone: 'Africa/Mogadishu',
  };
}
