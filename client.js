window.__ModuleLoader__.load({
  id: '@jiayuanzhang-space/dsh-shiji',
  factory(require) {
    const React = require('react')
    const {
      useCallback,
      useEffect,
      useId,
      useMemo,
      useRef,
      useState,
    } = React
    const h = React.createElement
    const API = '/api/dsh-shiji'
    const NS = 'shiji'

    // ---------------------------------------------------------------------
    // Copy. Keep Chinese and English dictionaries side by side so no visible
    // text is hard-coded in a component. The Host handles the plugin-manager
    // metadata in locale/*.json; these dictionaries belong to the live panel.
    // ---------------------------------------------------------------------

    const zh = {
      nav: '时迹',
      'brand.tagline': '把注意力，放回时间里。',
      'header.settings': '打开时迹设置',
      'date.prev': '前一天',
      'date.next': '后一天',
      'date.today': '回到今天',
      'date.todayTag': '今天',
      'status.recording': '正在记录',
      'status.paused': '已暂停',
      'status.idle': '空闲中 · 已停表',
      'status.starting': '正在准备',
      'status.error': '采样中断',
      'status.unsupported': '当前系统未支持',
      'status.stale': '等待新样本',
      'status.offline': '连接中断',
      'hero.today': '今日使用',
      'hero.day': '当天使用',
      'hero.noApps': '还没有记录',
      'hero.metaCount': '已记录 {n} 个应用',
      'hero.metaTop': '最长 · {name}',
      'hero.countShort': '{n} 个应用',
      'hero.longest': '最长',
      'hero.captionEmpty': '每一小段，都是刚刚过去的时间。',
      'hero.captionHover': '{name} · {range} · {duration}',
      'hero.ribbonEmpty': '时间带还空着，第一条记录很快就会出现。',
      'hero.ribbonEmptyPast': '这一天没有留下使用记录。',
      'hero.legendMore': '+{n}',
      'now.label': '此刻',
      'now.pausedTitle': '记录已暂停',
      'now.pausedDesc': '现在的时间不会计入。需要时随时继续。',
      'now.currentFront': '当前前台：{name}',
      'now.idleTitle': '空闲中，已自动停表',
      'now.idleDesc': '超过 {minutes} 分钟没有操作。动一下鼠标或键盘，计时会自动继续。',
      'now.starting': '正在读取前台应用…',
      'now.startingDesc': '第一条记录马上就到。',
      'now.staleTitle': '等待新样本',
      'now.staleDesc': '采样暂时没有新数据，时间不会继续累计。恢复后会自动更新。',
      'now.offlineTitle': '连接中断',
      'now.offlineDesc': '当前显示的是上一次数据。重新连接后会自动更新。',
      'now.errorTitle': '采样暂时中断',
      'now.errorDesc': '时迹会自动重试，也可以现在重启采样。',
      'now.unsupportedTitle': '暂不支持自动采样',
      'now.unsupportedDesc': '自动记录支持 Windows 与 macOS。',
      'now.noAppTitle': '没有检测到前台应用',
      'now.noAppDesc': '切换到要使用的软件，计时就会开始。',
      'now.runningDesc': '时迹正在记录这个窗口的停留时间。',
      'now.streak': '已连续 {duration}',
      'now.streakStart': '刚刚开始记录',
      'now.streakSeconds': '已连续 {s} 秒',
      'now.privacy': '无窗口标题 · 无联网',
      'now.focus': '关注当前应用',
      'now.focused': '已关注',
      'now.unfollow': '取消关注',
      'now.pause': '暂停记录',
      'now.resume': '继续记录',
      'now.retry': '重试采样',
      'watch.title': '关注的应用',
      'watch.subtitle': '你留意的软件，固定放在这里。',
      'watch.manage': '管理应用',
      'watch.emptyTitle': '还没有关注的应用',
      'watch.emptyDesc': '选一个常用的软件，之后它就会固定显示在这里。',
      'watch.emptyAction': '选择应用',
      'watch.todayShare': '占今天 {pct}',
      'watch.dayShare': '占当天 {pct}',
      'watch.remove': '取消关注 {name}',
      'watch.add': '关注 {name}',
      'watch.limit': '已关注 {n}/{max}',
      'watch.added': '已关注 {name}',
      'watch.removed': '已取消关注 {name}',
      'watch.sevenTitle': '近 7 天',
      'watch.sevenAria': '近 7 天：{days}',
      'watch.noTime': '尚未记录',
      'apps.title': '应用时长',
      'apps.subtitleToday': '今天 · 按使用时长排序',
      'apps.subtitleDay': '{date} · 按使用时长排序',
      'apps.all': '全部',
      'apps.watched': '已关注',
      'apps.showAll': '显示全部 {n} 个应用',
      'apps.showLess': '收起',
      'apps.emptyTitle': '这一天还没有记录',
      'apps.emptyToday': '时迹正在后台记录。使用几个软件后，几分钟再回来看看。',
      'apps.emptyPast': '这一天没有留下使用记录。',
      'apps.emptyWatched': '这一天还没有已关注应用的记录。',
      'apps.emptyWatchedTitle': '还没有已关注应用的记录',
      'apps.emptyWatchedDesc': '切换到“全部”，看看这一天还用了哪些软件。',
      'apps.backToday': '回到今天',
      'apps.share': '占当天 {pct}',
      'history.title': '使用节奏',
      'history.subtitle': '每天的使用总时长',
      'history.days': '{n} 天',
      'history.avg': '日均 {value}',
      'history.peak': '最高 {value}',
      'history.avgLabel': '日均',
      'history.peakLabel': '最高',
      'history.hint': '点击柱子查看当天',
      'history.aria': '{date}，{duration}',
      'dialog.apps.title': '选择要关注的应用',
      'dialog.apps.subtitle': '关注后固定显示在首页；时迹仍会记录其他应用的总时长。',
      'dialog.apps.listTitle': '看到的应用',
      'dialog.apps.empty': '还没有看到应用。保持时迹运行，切换一次软件后再回来。',
      'dialog.apps.done': '完成',
      'dialog.apps.privacy': '只记录应用名与时长，不保存窗口标题或网页。',
      'dialog.apps.follow': '关注',
      'dialog.apps.followed': '已关注',
      'dialog.apps.count': '已关注 {n}/{max}',
      'dialog.apps.maxHint': '已关注 {max} 个应用，取消一个后可以继续添加。',
      'dialog.settings.title': '时迹设置',
      'dialog.settings.subtitle': '按你的节奏记录，一切只留在本机。',
      'dialog.settings.recording': '自动记录',
      'dialog.settings.recordingHint': '关闭后采样仍会运行，但不会累计时长。',
      'dialog.settings.idle': '空闲时自动停表',
      'dialog.settings.idleHint': '超过所选时间没有键鼠操作，就不再计入使用时长。',
      'dialog.settings.minute': '{n} 分钟',
      'dialog.settings.privacyTitle': '数据与隐私',
      'dialog.settings.privacy1': '只保存应用名、应用标识与使用时长；不读取窗口标题、网页、截图或键盘输入。',
      'dialog.settings.privacy2': '所有记录只保存在这台电脑上，时迹不会联网或上传。',
      'dialog.settings.privacy3': '关闭插件或退出 DSH 后停止采样。',
      'dialog.settings.dataTitle': '本机记录',
      'dialog.settings.export': '导出 CSV',
      'dialog.settings.exporting': '正在导出…',
      'dialog.settings.exported': 'CSV 已导出',
      'dialog.settings.clear': '清空全部记录',
      'dialog.settings.clearTitle': '清空全部时长记录？',
      'dialog.settings.clearDesc': '这会删除所有日期的使用记录，关注列表与设置会保留。此操作无法撤销。',
      'dialog.settings.clearConfirm': '确认清空',
      'dialog.settings.cancel': '取消',
      'dialog.settings.cleared': '使用记录已清空',
      'dialog.settings.about': '关于时迹',
      'dialog.settings.aboutLine': '版本 {version} · {platform} · 每 {seconds} 秒采样',
      'dialog.settings.close': '关闭',
      'common.close': '关闭',
      'common.retry': '重试',
      'common.loading': '正在读取本机记录…',
      'common.loadError': '暂时读不到时迹的数据',
      'common.loadHint': '请确认 DSH 仍在运行，然后重试。',
      'banner.errorTitle': '采样暂时中断',
      'banner.errorBody': '时迹会自动重试。也可以立即重新启动采样。',
      'banner.errorDetails': '技术详情',
      'banner.retry': '重试采样',
      'banner.dataReset': '旧数据文件无法读取，已保留备份并重新开始记录。',
      'banner.unsupported': '自动采样仅支持 Windows 与 macOS。',
      'banner.offline': '连接中断，显示的是上一次数据。',
      'banner.offlineRetry': '重新连接',
      'error.watchlist_full': '最多关注 {max} 个应用。',
      'error.unknown_app': '时迹还没见过这个应用，切换过去使用几秒后再试。',
      'error.invalid_app': '没有找到这个应用。',
      'error.storage_failed': '无法保存记录，请检查数据目录的写入权限。',
      'error.invalid_idle': '请选择 1、2、5 或 10 分钟。',
      'error.invalid_date': '日期格式不正确。',
      'error.invalid_action': '这个操作暂不支持。',
      'error.invalid_payload': '请求内容不正确。',
      'error.invalid_request': '请求格式不正确。',
      'error.network': '请求失败，请稍后再试。',
      'error.unknown': '操作没有完成，请稍后再试。',
      'common.dismiss': '知道了',
      'duration.hours': '小时',
      'duration.minutes': '分钟',
      'duration.seconds': '秒',
      'duration.zero': '0 分钟',
      'duration.lessMinute': '不足 1 分钟',
      'duration.secondsValue': '{s} 秒',
      'duration.minutesValue': '{m} 分钟',
      'duration.hoursValue': '{h} 小时',
      'duration.hoursMinutesValue': '{h} 小时 {m} 分钟',
      'duration.shortMinutes': '{m} 分钟',
      'duration.shortHours': '{h} 小时',
      'duration.shortHoursMinutes': '{h} 小时 {m} 分',
      'toast.paused': '已暂停记录',
      'toast.resumed': '已继续记录',
      'toast.idleSaved': '空闲停表时间已更新',
      'footer.privacy': '所有数据只保存在这台电脑',
      'footer.local': '不记录窗口标题、网页或输入内容',
    }

    const en = {
      nav: 'Shiji',
      'brand.tagline': 'Know where your attention goes.',
      'header.settings': 'Open Shiji settings',
      'date.prev': 'Previous day',
      'date.next': 'Next day',
      'date.today': 'Back to today',
      'date.todayTag': 'Today',
      'status.recording': 'Recording',
      'status.paused': 'Paused',
      'status.idle': 'Idle · timer stopped',
      'status.starting': 'Getting ready',
      'status.error': 'Sampler interrupted',
      'status.unsupported': 'Unsupported OS',
      'status.stale': 'Waiting for a sample',
      'status.offline': 'Connection lost',
      'hero.today': 'Today’s use',
      'hero.day': 'Use on this day',
      'hero.noApps': 'No time recorded yet',
      'hero.metaCount': 'Across {n} apps',
      'hero.metaTop': 'Longest · {name}',
      'hero.countShort': '{n} apps',
      'hero.longest': 'Longest',
      'hero.captionEmpty': 'Every small block is time you just spent.',
      'hero.captionHover': '{name} · {range} · {duration}',
      'hero.ribbonEmpty': 'The time ribbon is still empty. Your first block will appear soon.',
      'hero.ribbonEmptyPast': 'No app time was recorded on this day.',
      'hero.legendMore': '+{n}',
      'now.label': 'Right now',
      'now.pausedTitle': 'Recording is paused',
      'now.pausedDesc': 'Current time is not counted. Resume whenever you are ready.',
      'now.currentFront': 'In front now: {name}',
      'now.idleTitle': 'Idle — timer stopped',
      'now.idleDesc': 'No input for over {minutes} min. Move the mouse or type to continue.',
      'now.starting': 'Reading the foreground app…',
      'now.startingDesc': 'The first record is on its way.',
      'now.staleTitle': 'Waiting for a fresh sample',
      'now.staleDesc': 'Sampling has not produced new data, so time is not increasing. This view refreshes when it resumes.',
      'now.offlineTitle': 'Connection lost',
      'now.offlineDesc': 'Showing the last snapshot. It will refresh after reconnecting.',
      'now.errorTitle': 'Sampling is interrupted',
      'now.errorDesc': 'Shiji will retry automatically, or you can restart sampling now.',
      'now.unsupportedTitle': 'Automatic sampling is unavailable',
      'now.unsupportedDesc': 'Automatic recording works on Windows and macOS.',
      'now.noAppTitle': 'No foreground app detected',
      'now.noAppDesc': 'Switch to the app you are using and the timer will start.',
      'now.runningDesc': 'Shiji is recording time spent in this window.',
      'now.streak': '{duration} in a row',
      'now.streakStart': 'Just started',
      'now.streakSeconds': '{s}s in a row',
      'now.privacy': 'No window titles · No network',
      'now.focus': 'Follow this app',
      'now.focused': 'Following',
      'now.unfollow': 'Unfollow',
      'now.pause': 'Pause recording',
      'now.resume': 'Resume recording',
      'now.retry': 'Retry sampling',
      'watch.title': 'Followed apps',
      'watch.subtitle': 'The software you care about, kept in view.',
      'watch.manage': 'Manage apps',
      'watch.emptyTitle': 'No followed apps yet',
      'watch.emptyDesc': 'Pick an app you use often and it will stay right here.',
      'watch.emptyAction': 'Choose apps',
      'watch.todayShare': '{pct} of today',
      'watch.dayShare': '{pct} of this day',
      'watch.remove': 'Unfollow {name}',
      'watch.add': 'Follow {name}',
      'watch.limit': '{n}/{max} followed',
      'watch.added': 'Following {name}',
      'watch.removed': 'Unfollowed {name}',
      'watch.sevenTitle': 'Last 7 days',
      'watch.sevenAria': 'Last 7 days: {days}',
      'watch.noTime': 'No time yet',
      'apps.title': 'App time',
      'apps.subtitleToday': 'Today · sorted by time',
      'apps.subtitleDay': '{date} · sorted by time',
      'apps.all': 'All',
      'apps.watched': 'Followed',
      'apps.showAll': 'Show all {n} apps',
      'apps.showLess': 'Show less',
      'apps.emptyTitle': 'Nothing recorded on this day',
      'apps.emptyToday': 'Shiji is recording in the background. Use a few apps and check back in a minute.',
      'apps.emptyPast': 'No app time was recorded on this day.',
      'apps.emptyWatched': 'No followed app was recorded on this day.',
      'apps.emptyWatchedTitle': 'No followed app recorded',
      'apps.emptyWatchedDesc': 'Switch to “All” to see which other apps were used on this day.',
      'apps.backToday': 'Back to today',
      'apps.share': '{pct} of the day',
      'history.title': 'Daily rhythm',
      'history.subtitle': 'Total recorded time per day',
      'history.days': '{n} days',
      'history.avg': 'Daily average {value}',
      'history.peak': 'Peak {value}',
      'history.avgLabel': 'Daily average',
      'history.peakLabel': 'Peak',
      'history.hint': 'Select a bar to open that day',
      'history.aria': '{date}, {duration}',
      'dialog.apps.title': 'Choose apps to follow',
      'dialog.apps.subtitle': 'Followed apps stay on the overview. Shiji still records the total time of other apps.',
      'dialog.apps.listTitle': 'Apps seen',
      'dialog.apps.empty': 'No apps seen yet. Keep Shiji running, switch to another app, then come back.',
      'dialog.apps.done': 'Done',
      'dialog.apps.privacy': 'Only app names and time are recorded. Window titles and web pages are never saved.',
      'dialog.apps.follow': 'Follow',
      'dialog.apps.followed': 'Following',
      'dialog.apps.count': '{n}/{max} followed',
      'dialog.apps.maxHint': 'You are following {max} apps. Unfollow one to add another.',
      'dialog.settings.title': 'Shiji settings',
      'dialog.settings.subtitle': 'Record at your own pace. Everything stays on this computer.',
      'dialog.settings.recording': 'Automatic recording',
      'dialog.settings.recordingHint': 'When off, sampling continues but no time is added.',
      'dialog.settings.idle': 'Stop the clock when idle',
      'dialog.settings.idleHint': 'After the chosen time without mouse or keyboard input, time is no longer counted.',
      'dialog.settings.minute': '{n} min',
      'dialog.settings.privacyTitle': 'Data & privacy',
      'dialog.settings.privacy1': 'Stores only app names, app identifiers and duration. Window titles, web pages, screenshots and keyboard input are never read.',
      'dialog.settings.privacy2': 'All records stay on this computer. Shiji makes no network requests and uploads nothing.',
      'dialog.settings.privacy3': 'Sampling stops when the plugin is disabled or DSH quits.',
      'dialog.settings.dataTitle': 'Local records',
      'dialog.settings.export': 'Export CSV',
      'dialog.settings.exporting': 'Exporting…',
      'dialog.settings.exported': 'CSV exported',
      'dialog.settings.clear': 'Clear all records',
      'dialog.settings.clearTitle': 'Clear all time records?',
      'dialog.settings.clearDesc': 'This deletes usage records for every date while keeping your followed apps and settings. It cannot be undone.',
      'dialog.settings.clearConfirm': 'Clear records',
      'dialog.settings.cancel': 'Cancel',
      'dialog.settings.cleared': 'Usage records cleared',
      'dialog.settings.about': 'About Shiji',
      'dialog.settings.aboutLine': 'Version {version} · {platform} · sampled every {seconds}s',
      'dialog.settings.close': 'Close',
      'common.close': 'Close',
      'common.retry': 'Try again',
      'common.loading': 'Reading local records…',
      'common.loadError': 'Shiji data is unavailable right now',
      'common.loadHint': 'Make sure DSH is still running, then try again.',
      'banner.errorTitle': 'Sampling is interrupted',
      'banner.errorBody': 'Shiji retries automatically. You can also restart sampling now.',
      'banner.errorDetails': 'Technical details',
      'banner.retry': 'Retry sampling',
      'banner.dataReset': 'The old data file was unreadable. A backup was kept and recording started fresh.',
      'banner.unsupported': 'Automatic sampling is available on Windows and macOS only.',
      'banner.offline': 'Connection lost. Showing the last snapshot.',
      'banner.offlineRetry': 'Reconnect',
      'error.watchlist_full': 'You can follow up to {max} apps.',
      'error.unknown_app': 'Shiji has not seen that app yet. Switch to it for a few seconds, then try again.',
      'error.invalid_app': 'That app could not be found.',
      'error.storage_failed': 'The record could not be saved. Check that the data folder is writable.',
      'error.invalid_idle': 'Choose 1, 2, 5 or 10 minutes.',
      'error.invalid_date': 'That date is not valid.',
      'error.invalid_action': 'That action is not supported.',
      'error.invalid_payload': 'The request was incomplete.',
      'error.invalid_request': 'The request was not valid.',
      'error.network': 'The request failed. Please try again.',
      'error.unknown': 'The action did not finish. Please try again.',
      'common.dismiss': 'Dismiss',
      'duration.hours': 'hr',
      'duration.minutes': 'min',
      'duration.seconds': 'sec',
      'duration.zero': '0 min',
      'duration.lessMinute': 'Less than 1 min',
      'duration.secondsValue': '{s} sec',
      'duration.minutesValue': '{m} min',
      'duration.hoursValue': '{h} hr',
      'duration.hoursMinutesValue': '{h} hr {m} min',
      'duration.shortMinutes': '{m}m',
      'duration.shortHours': '{h}h',
      'duration.shortHoursMinutes': '{h}h {m}m',
      'toast.paused': 'Recording paused',
      'toast.resumed': 'Recording resumed',
      'toast.idleSaved': 'Idle stop time updated',
      'footer.privacy': 'All data stays on this computer',
      'footer.local': 'No window titles, web pages or input are recorded',
    }

    // ---------------------------------------------------------------------
    // Formatting and time helpers. Calendar days are always handled as local
    // date keys; the ribbon uses Host-provided day bounds so it stays aligned
    // even when the page is opened from another timezone.
    // ---------------------------------------------------------------------

    const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const WEEKDAYS_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

    function interpolate(text, params) {
      if (!params) return String(text)
      return String(text).replace(/\{(\w+)\}/g, (match, key) =>
        Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match,
      )
    }

    function tf(t, key, params) {
      const value = typeof t === 'function' ? t(key) : key
      return interpolate(value === undefined || value === null || value === '' ? key : value, params)
    }

    function pad2(value) {
      return String(value).padStart(2, '0')
    }

    function parseDateKey(value) {
      const [year, month, day] = String(value).split('-').map(Number)
      return new Date(year, month - 1, day, 12, 0, 0, 0)
    }

    function dateKeyOf(date) {
      return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
    }

    function shiftDateKey(value, deltaDays) {
      const date = parseDateKey(value)
      date.setDate(date.getDate() + deltaDays)
      return dateKeyOf(date)
    }

    function dayLabel(value, language, short = false) {
      const date = parseDateKey(value)
      if (language === 'en') {
        return short
          ? `${WEEKDAYS_EN[date.getDay()]}, ${MONTHS_EN[date.getMonth()]} ${date.getDate()}`
          : `${WEEKDAYS_EN[date.getDay()]}, ${MONTHS_EN[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
      }
      return `${date.getMonth() + 1}月${date.getDate()}日 · ${WEEKDAYS_ZH[date.getDay()]}`
    }

    function shortDate(value, language) {
      const date = parseDateKey(value)
      return language === 'en'
        ? `${MONTHS_EN[date.getMonth()]} ${date.getDate()}`
        : `${date.getMonth() + 1}月${date.getDate()}日`
    }

    function weekdayShort(value, language) {
      const date = parseDateKey(value)
      return language === 'en' ? WEEKDAYS_EN[date.getDay()] : WEEKDAYS_ZH[date.getDay()]
    }

    function durationParts(ms) {
      const seconds = Math.max(0, Math.floor(ms / 1000))
      const minutes = Math.floor(seconds / 60)
      const hours = Math.floor(minutes / 60)
      const remainder = minutes % 60
      if (hours > 0) {
        return remainder > 0
          ? [
              { kind: 'num', value: hours },
              { kind: 'unit', key: 'duration.hours' },
              { kind: 'num', value: remainder },
              { kind: 'unit', key: 'duration.minutes' },
            ]
          : [
              { kind: 'num', value: hours },
              { kind: 'unit', key: 'duration.hours' },
            ]
      }
      if (minutes > 0) {
        return [
          { kind: 'num', value: minutes },
          { kind: 'unit', key: 'duration.minutes' },
        ]
      }
      if (seconds > 0) {
        return [
          { kind: 'num', value: seconds },
          { kind: 'unit', key: 'duration.seconds' },
        ]
      }
      return [
        { kind: 'num', value: 0 },
        { kind: 'unit', key: 'duration.minutes' },
      ]
    }

    function durationString(ms, t, options = {}) {
      const short = options.short === true
      const seconds = Math.max(0, Math.floor(ms / 1000))
      if (seconds < 1) return short ? tf(t, 'duration.zero') : tf(t, 'duration.zero')
      if (seconds < 60) {
        if (short) return tf(t, 'duration.lessMinute')
        return tf(t, 'duration.secondsValue', { s: seconds })
      }
      const totalMinutes = Math.floor(seconds / 60)
      const hours = Math.floor(totalMinutes / 60)
      const minutes = totalMinutes % 60
      if (short) {
        if (hours > 0) {
          return minutes > 0
            ? tf(t, 'duration.shortHoursMinutes', { h: hours, m: minutes })
            : tf(t, 'duration.shortHours', { h: hours })
        }
        return tf(t, 'duration.shortMinutes', { m: minutes })
      }
      if (hours > 0) {
        return minutes > 0
          ? tf(t, 'duration.hoursMinutesValue', { h: hours, m: minutes })
          : tf(t, 'duration.hoursValue', { h: hours })
      }
      return tf(t, 'duration.minutesValue', { m: minutes })
    }

    function durationLead(ms, t) {
      const parts = durationParts(ms)
      if (parts.length === 2) return { count: parts[0].value, unit: tf(t, parts[1].key) }
      return {
        count: `${parts[0].value}${tf(t, parts[1].key)} ${parts[2].value}`,
        unit: tf(t, parts[3].key),
      }
    }

    function percentString(share) {
      const pct = Math.max(0, Math.min(100, Number(share) * 100))
      if (pct <= 0) return '0%'
      if (pct < 10) return `${pct.toFixed(1)}%`
      return `${Math.round(pct)}%`
    }

    function clockFromOffset(offsetMs, dayLengthMs, isEnd = false) {
      if (isEnd && offsetMs >= dayLengthMs - 30000) return '24:00'
      const minutes = Math.max(0, Math.min(24 * 60, Math.floor(Math.max(0, offsetMs) / 60000)))
      return `${pad2(Math.floor(minutes / 60))}:${pad2(minutes % 60)}`
    }

    function ribbonRange(iv, snap) {
      return `${clockFromOffset(iv.start - snap.dayStart, snap.dayEnd - snap.dayStart)}–${clockFromOffset(iv.end - snap.dayStart, snap.dayEnd - snap.dayStart, true)}`
    }

    function appInitial(name) {
      const chars = Array.from(String(name || '').trim())
      return chars[0] ? chars[0].toUpperCase() : '·'
    }

    function platformLabel(platform) {
      if (platform === 'darwin') return 'macOS'
      if (platform === 'win32') return 'Windows'
      return platform || '—'
    }

    function normalizeTone(tone) {
      return ((Number(tone) || 0) % 6 + 6) % 6
    }

    function errorCodeOf(error) {
      return error && typeof error.code === 'string' ? error.code : 'unknown'
    }

    function localizeError(t, error, snapshot) {
      const code = errorCodeOf(error)
      const known = [
        'watchlist_full',
        'unknown_app',
        'invalid_app',
        'storage_failed',
        'invalid_idle',
        'invalid_date',
        'invalid_action',
        'invalid_payload',
        'invalid_request',
        'network',
      ]
      if (known.includes(code)) {
        return tf(t, `error.${code}`, { max: snapshot?.limits?.maxWatched ?? 12 })
      }
      return t('error.unknown')
    }

    async function requestJson(url, options) {
      let response
      try {
        response = await fetch(url, { cache: 'no-store', ...options })
      } catch {
        const error = new Error('network')
        error.code = 'network'
        throw error
      }
      let data = null
      try {
        data = await response.json()
      } catch {
        data = null
      }
      if (!response.ok || !data || data.ok !== true) {
        const error = new Error(data && data.error ? data.error : `HTTP ${response.status}`)
        error.code = data && data.code ? data.code : 'unknown'
        throw error
      }
      return data
    }

    function snapshotUrl(date, rangeDays) {
      const params = new URLSearchParams()
      params.set('rangeDays', String(rangeDays))
      if (date) params.set('date', date)
      return `${API}/state?${params.toString()}`
    }

    // ---------------------------------------------------------------------
    // Small, consistent inline icon set. Everything inherits currentColor.
    // ---------------------------------------------------------------------

    const ICON_PATHS = {
      pause: [
        ['rect', { x: 7, y: 5, width: 3.2, height: 14, rx: 1.1, fill: 'currentColor', stroke: 'none' }],
        ['rect', { x: 13.8, y: 5, width: 3.2, height: 14, rx: 1.1, fill: 'currentColor', stroke: 'none' }],
      ],
      play: [['path', { d: 'M8 5.5v13l10.5-6.5L8 5.5Z', fill: 'currentColor', stroke: 'none' }]],
      star: [['path', { d: 'm12 3.6 2.64 5.35 5.9.86-4.27 4.17 1.01 5.88L12 17 6.72 19.86l1.01-5.88L3.46 9.81l5.9-.86L12 3.6Z' }]],
      starFilled: [['path', { d: 'm12 3.6 2.64 5.35 5.9.86-4.27 4.17 1.01 5.88L12 17 6.72 19.86l1.01-5.88L3.46 9.81l5.9-.86L12 3.6Z', fill: 'currentColor' }]],
      settings: [
        ['path', { d: 'M4 7h9M17 7h3M4 17h3M11 17h9' }],
        ['circle', { cx: 15.5, cy: 7, r: 2.1 }],
        ['circle', { cx: 8.5, cy: 17, r: 2.1 }],
      ],
      close: [['path', { d: 'm6 6 12 12M18 6 6 18' }]],
      chevronLeft: [['path', { d: 'm14.5 5.5-6.5 6.5 6.5 6.5' }]],
      chevronRight: [['path', { d: 'm9.5 5.5 6.5 6.5-6.5 6.5' }]],
      shield: [
        ['path', { d: 'M12 3.5 19 6v5.2c0 4.4-2.9 7.4-7 9.3-4.1-1.9-7-4.9-7-9.3V6l7-2.5Z' }],
        ['path', { d: 'm8.8 12 2.1 2.1 4.4-4.4' }],
      ],
      download: [['path', { d: 'M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14' }]],
      trash: [
        ['path', { d: 'M5 7h14M9 7V4.5h6V7M7.5 7l.8 12h7.4l.8-12M10 10.5v5M14 10.5v5' }],
      ],
      check: [['path', { d: 'm5 12.5 4.3 4.3L19 6.8' }]],
      calendar: [
        ['rect', { x: 4, y: 5.5, width: 16, height: 14.5, rx: 2.5 }],
        ['path', { d: 'M8 3.5v4M16 3.5v4M4 10h16' }],
      ],
      refresh: [['path', { d: 'M19 8V4.5l-2.6 2.6A7.5 7.5 0 1 0 19.2 14' }]],
      moon: [['path', { d: 'M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7Z' }]],
      plus: [['path', { d: 'M12 5v14M5 12h14' }]],
      info: [
        ['circle', { cx: 12, cy: 12, r: 8.5 }],
        ['path', { d: 'M12 10.8v5M12 7.6h.01' }],
      ],
      pie: [
        ['path', { d: 'M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12V3.5Z' }],
        ['path', { d: 'M14.8 3.9a8.5 8.5 0 0 1 5.3 5.3h-5.3V3.9Z' }],
      ],
    }

    function Icon({ name, size = 18, strokeWidth = 1.8, className = '' }) {
      const shapes = ICON_PATHS[name] || []
      return h(
        'svg',
        {
          className: `sj-icon ${className}`.trim(),
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        ...shapes.map(([tag, attributes], index) => h(tag, { key: index, ...attributes })),
      )
    }

    function ShijiMark({ size = 22 }) {
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 36 36',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
        },
        h('path', {
          d: 'M28.4 15.1A10.9 10.9 0 1 0 26.4 23.5',
          stroke: 'currentColor',
          strokeWidth: 3.25,
          strokeLinecap: 'round',
        }),
        h('path', {
          d: 'M18.1 10.9v7.2l4.6 2.8',
          stroke: 'currentColor',
          strokeWidth: 3.1,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        }),
        h('circle', { cx: 29, cy: 9.2, r: 2.35, fill: 'currentColor' }),
      )
    }

    function SidebarIcon({ size = 18 }) {
      return h(ShijiMark, { size })
    }

    function AppGlyph({ app, size = 36 }) {
      const tone = normalizeTone(app.tone)
      return h(
        'span',
        {
          className: `sj-glyph sj-tone-${tone}`,
          style: { width: size, height: size, fontSize: Math.max(12, Math.round(size * 0.43)) },
          'aria-hidden': 'true',
        },
        appInitial(app.name),
      )
    }

    // ---------------------------------------------------------------------
    // Self-contained visual system. Every colour is derived from a live DSH
    // theme token; unmounting the panel removes the style element with it.
    // ---------------------------------------------------------------------

    const CSS = String.raw`
.sj-page {
  --sj-bg: var(--dsw-alias-bg-base);
  --sj-surface: var(--dsw-alias-bg-layer-1);
  --sj-surface-2: var(--dsw-alias-bg-layer-2);
  --sj-overlay: var(--dsw-alias-bg-overlay);
  --sj-line: var(--dsw-alias-border-l1);
  --sj-line-2: var(--dsw-alias-border-l2);
  --sj-text: var(--dsw-alias-label-primary);
  --sj-muted: var(--dsw-alias-label-secondary);
  --sj-brand: var(--dsw-alias-brand-primary);
  --sj-success: var(--dsw-alias-state-success-primary);
  --sj-warn: var(--dsw-alias-state-warn-primary);
  --sj-err: var(--dsw-alias-state-error-primary);
  --sj-idle: var(--dsw-alias-state-idle-primary);
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  background: var(--sj-bg);
  color: var(--sj-text);
  font-family: var(--dsw-font-family, system-ui, -apple-system, "Segoe UI", sans-serif);
  font-size: 14px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.sj-page--modal-open { overflow: hidden; }
.sj-page, .sj-page *, .sj-page *::before, .sj-page *::after { box-sizing: border-box; }
.sj-page button { font: inherit; color: inherit; }
.sj-page button:focus-visible, .sj-page [tabindex]:focus-visible {
  outline: 2px solid var(--sj-brand);
  outline-offset: 2px;
}
.sj-container {
  width: 100%;
  container-type: inline-size;
}
.sj-inner {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 30px 32px 42px;
}
.sj-icon { display: block; flex: none; }
.sj-tone-0 { --sj-tone: var(--sj-brand); }
.sj-tone-1 { --sj-tone: var(--sj-success); }
.sj-tone-2 { --sj-tone: color-mix(in srgb, var(--sj-brand) 42%, var(--sj-warn)); }
.sj-tone-3 { --sj-tone: var(--sj-warn); }
.sj-tone-4 { --sj-tone: color-mix(in srgb, var(--sj-brand) 44%, var(--sj-muted)); }
.sj-tone-5 { --sj-tone: color-mix(in srgb, var(--sj-err) 62%, var(--sj-warn)); }

/* Header and date navigation */
.sj-top { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.sj-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
.sj-brandmark {
  width: 40px; height: 40px; flex: none; border-radius: 12px;
  display: grid; place-items: center; color: var(--sj-brand);
  background: color-mix(in srgb, var(--sj-brand) 11%, var(--sj-surface-2));
}
.sj-brandtext { min-width: 0; }
.sj-brandtext h1 {
  margin: 0; font-size: 20px; font-weight: 650; line-height: 1.25;
  letter-spacing: -0.025em;
}
.sj-tagline { margin: 2px 0 0; font-size: 12.5px; color: var(--sj-muted); }
.sj-top-actions { display: flex; align-items: center; gap: 8px; flex: none; }
.sj-status {
  display: inline-flex; align-items: center; gap: 7px; height: 30px;
  padding: 0 11px; border-radius: 999px; border: 1px solid var(--sj-line);
  background: var(--sj-surface); color: var(--sj-muted);
  font-size: 12px; font-weight: 500; white-space: nowrap;
}
.sj-status-dot { position: relative; width: 7px; height: 7px; border-radius: 50%; background: var(--sj-brand); flex: none; }
.sj-status--recording { color: var(--sj-text); }
.sj-status--recording .sj-status-dot { background: var(--sj-success); }
.sj-status--recording .sj-status-dot::after {
  content: ''; position: absolute; inset: -4px; border-radius: 50%;
  border: 1px solid var(--sj-success); animation: sj-pulse 2.4s ease-out infinite;
}
.sj-status--paused .sj-status-dot { background: var(--sj-warn); }
.sj-status--idle .sj-status-dot { background: var(--sj-idle); }
.sj-status--error { color: var(--sj-err); border-color: color-mix(in srgb, var(--sj-err) 30%, var(--sj-line)); }
.sj-status--error .sj-status-dot { background: var(--sj-err); }
.sj-status--starting .sj-status-dot { background: var(--sj-brand); animation: sj-soft-pulse 1.4s ease-in-out infinite; }
.sj-status--unsupported .sj-status-dot { background: var(--sj-idle); }
.sj-status--stale .sj-status-dot { background: var(--sj-idle); animation: sj-soft-pulse 1.6s ease-in-out infinite; }
.sj-status--offline { color: var(--sj-err); border-color: color-mix(in srgb, var(--sj-err) 30%, var(--sj-line)); }
.sj-status--offline .sj-status-dot { background: var(--sj-err); }
.sj-iconbtn {
  width: 32px; height: 32px; border: 1px solid transparent; border-radius: 9px;
  display: inline-grid; place-items: center; flex: none; cursor: pointer;
  background: transparent; color: var(--sj-muted);
  transition: background .15s ease, border-color .15s ease, color .15s ease;
}
.sj-iconbtn:hover { background: var(--sj-surface); border-color: var(--sj-line); color: var(--sj-text); }
.sj-iconbtn:disabled { opacity: .35; cursor: default; }
.sj-iconbtn:disabled:hover { background: transparent; border-color: transparent; color: var(--sj-muted); }
.sj-daterow {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  margin: 16px 2px 20px;
}
.sj-date-main { display: flex; align-items: center; gap: 8px; min-width: 0; }
.sj-date-icon { color: var(--sj-muted); display: inline-flex; }
.sj-date-label { font-size: 15px; font-weight: 600; letter-spacing: -0.012em; white-space: nowrap; }
.sj-date-tag {
  margin-left: 2px; padding: 2px 7px; border-radius: 999px;
  font-size: 11px; font-weight: 600; color: var(--sj-brand);
  background: color-mix(in srgb, var(--sj-brand) 11%, transparent); white-space: nowrap;
}
.sj-date-nav { display: flex; align-items: center; gap: 3px; flex: none; }
.sj-date-nav .sj-iconbtn { width: 29px; height: 29px; border-color: var(--sj-line); background: var(--sj-surface); }
.sj-date-nav .sj-iconbtn:hover { background: var(--sj-surface-2); }
.sj-textbtn {
  margin-left: 5px; height: 29px; padding: 0 10px; border-radius: 8px;
  border: 1px solid var(--sj-line); background: var(--sj-surface);
  font-size: 12px; font-weight: 500; color: var(--sj-text); cursor: pointer;
  white-space: nowrap; transition: background .15s ease, border-color .15s ease;
}
.sj-textbtn:hover { background: var(--sj-surface-2); border-color: var(--sj-line-2); }

/* Notices */
.sj-banner {
  display: flex; align-items: center; gap: 11px; margin-bottom: 13px;
  padding: 10px 13px; border-radius: 11px; border: 1px solid var(--sj-line);
  background: var(--sj-surface); font-size: 12.5px;
}
.sj-banner--error {
  border-color: color-mix(in srgb, var(--sj-err) 30%, var(--sj-line));
  background: color-mix(in srgb, var(--sj-err) 7%, var(--sj-surface));
}
.sj-banner--warning {
  border-color: color-mix(in srgb, var(--sj-warn) 32%, var(--sj-line));
  background: color-mix(in srgb, var(--sj-warn) 8%, var(--sj-surface));
}
.sj-banner-icon { display: inline-flex; color: var(--sj-err); flex: none; }
.sj-banner--warning .sj-banner-icon { color: var(--sj-warn); }
.sj-banner-text { flex: 1; min-width: 0; }
.sj-banner-title { font-weight: 600; line-height: 1.45; }
.sj-banner-detail {
  margin-top: 1px; color: var(--sj-muted); font-size: 11.5px; line-height: 1.5;
  overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
  overflow-wrap: anywhere;
}
.sj-banner-details { margin-top: 4px; color: var(--sj-muted); font-size: 11.5px; line-height: 1.5; }
.sj-banner-details summary { cursor: pointer; width: fit-content; }
.sj-banner-details code {
  display: block; margin-top: 4px; white-space: pre-wrap; overflow-wrap: anywhere;
  font-size: 11px; user-select: text; color: var(--sj-text);
}
.sj-banner .sj-btn { flex: none; }
.sj-modal-alert { margin: 2px 0 12px; flex-wrap: wrap; }

/* Cards and hero */
.sj-card {
  min-width: 0; padding: 22px 24px; border-radius: 14px;
  border: 1px solid var(--sj-line); background: var(--sj-surface);
}
.sj-hero {
  display: grid; grid-template-columns: minmax(0, 1.72fr) minmax(250px, .62fr);
  gap: 16px; align-items: stretch;
}
.sj-hero-card {
  min-height: 266px; padding: 22px 24px 17px; display: flex; flex-direction: column;
  background: linear-gradient(135deg, var(--sj-surface) 68%, color-mix(in srgb, var(--sj-brand) 5%, var(--sj-surface)) 100%);
}
.sj-eyebrow { font-size: 12px; font-weight: 600; letter-spacing: .025em; color: var(--sj-muted); }
.sj-hero-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.sj-hero-count { font-size: 11.5px; color: var(--sj-muted); white-space: nowrap; }
.sj-hero-total {
  display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 4px;
  margin: 10px 0 3px; font-size: 46px; line-height: 1.15; font-weight: 650;
  letter-spacing: -0.045em; font-variant-numeric: tabular-nums;
}
.sj-total-num { color: var(--sj-text); }
.sj-total-unit {
  margin: 0 7px 0 1px; color: var(--sj-muted); font-size: .39em;
  font-weight: 500; letter-spacing: 0; white-space: nowrap;
}
.sj-total-unit:last-child { margin-right: 0; }
.sj-hero-meta {
  display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px;
  min-height: 20px; color: var(--sj-muted); font-size: 12.5px;
}
.sj-meta-dot { width: 3px; height: 3px; border-radius: 50%; background: currentColor; opacity: .55; }
.sj-meta-name {
  color: var(--sj-text); font-weight: 500; max-width: 190px;
  overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
}
.sj-ribbon-zone { margin-top: auto; padding-top: 19px; }
.sj-ribbon {
  position: relative; height: 30px; border-radius: 9px; overflow: hidden;
  background: var(--sj-surface-2);
  border: 1px solid color-mix(in srgb, var(--sj-line) 65%, transparent);
}
.sj-ribbon-block {
  position: absolute; top: 4px; bottom: 4px; min-width: 2px; padding: 0;
  display: block; border: 0; border-radius: 4px; background: var(--sj-tone, var(--sj-brand));
  cursor: default; transition: filter .15s ease;
}
.sj-ribbon-block:hover { filter: brightness(1.12) saturate(1.08); z-index: 2; }
.sj-ribbon-block:focus-visible { outline: 2px solid var(--sj-text); outline-offset: -2px; z-index: 3; }
.sj-ribbon-now {
  position: absolute; top: 0; bottom: 0; width: 1.5px; z-index: 4;
  background: var(--sj-text); opacity: .72; pointer-events: none;
}
.sj-ribbon-now::before {
  content: ''; position: absolute; top: 0; left: -2.25px;
  width: 6px; height: 6px; border-radius: 50%; background: var(--sj-text);
}
.sj-ribbon-ticks {
  display: flex; justify-content: space-between; margin-top: 6px;
  color: var(--sj-muted); font-size: 10.5px; letter-spacing: .01em;
  font-variant-numeric: tabular-nums;
}
.sj-ribbon-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  min-height: 21px; margin-top: 8px; color: var(--sj-muted); font-size: 11.5px;
}
.sj-ribbon-caption {
  flex: 1; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
}
.sj-ribbon-caption--hover { color: var(--sj-text); }
.sj-legend { display: flex; align-items: center; gap: 11px; flex: none; max-width: 54%; }
.sj-legend-item { display: flex; align-items: center; gap: 5px; min-width: 0; }
.sj-legend-dot { width: 6px; height: 6px; border-radius: 50%; flex: none; background: var(--sj-tone, var(--sj-brand)); }
.sj-legend-name { max-width: 74px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.sj-legend-more { flex: none; }

.sj-now-card { min-height: 266px; padding: 20px 20px 16px; display: flex; flex-direction: column; }
.sj-now-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 15px; }
.sj-now-body { display: flex; align-items: flex-start; gap: 12px; flex: 1; min-height: 0; }
.sj-now-icon {
  width: 44px; height: 44px; flex: none; border-radius: 13px; display: grid; place-items: center;
  color: var(--sj-brand); background: var(--sj-surface-2);
}
.sj-now-icon--warn { color: var(--sj-warn); background: color-mix(in srgb, var(--sj-warn) 10%, var(--sj-surface-2)); }
.sj-now-icon--error { color: var(--sj-err); background: color-mix(in srgb, var(--sj-err) 10%, var(--sj-surface-2)); }
.sj-now-icon--muted { color: var(--sj-muted); }
.sj-now-copy { min-width: 0; flex: 1; }
.sj-now-title {
  margin: 1px 0 5px; font-size: 18px; font-weight: 600; line-height: 1.35;
  letter-spacing: -0.02em; overflow-wrap: anywhere;
}
.sj-now-title--app { font-size: 22px; }
.sj-now-desc { margin: 0; color: var(--sj-muted); font-size: 12.5px; line-height: 1.65; }
.sj-now-copy > .sj-now-desc + .sj-now-desc { margin-top: 5px; }
.sj-now-streak {
  display: inline-flex; align-items: center; gap: 5px; margin-top: 7px;
  color: var(--sj-text); font-size: 12.5px; font-weight: 500; flex-wrap: wrap;
}
.sj-now-streak-dot { width: 4px; height: 4px; border-radius: 50%; background: var(--sj-success); }
.sj-now-bottom {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
  margin-top: 15px; padding-top: 12px; border-top: 1px solid var(--sj-line);
}
.sj-now-actions { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.sj-now-privacy {
  display: flex; align-items: center; gap: 5px; margin-top: 11px;
  color: var(--sj-muted); font-size: 10.5px; line-height: 1.4;
}

/* Buttons */
.sj-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  height: 33px; padding: 0 12px; border: 1px solid var(--sj-line); border-radius: 9px;
  background: var(--sj-surface); color: var(--sj-text); font-size: 12.5px; font-weight: 500;
  white-space: nowrap; cursor: pointer; transition: background .15s ease, border-color .15s ease, color .15s ease;
}
.sj-btn:hover { background: var(--sj-surface-2); border-color: var(--sj-line-2); }
.sj-btn:disabled { opacity: .5; cursor: default; }
.sj-btn--primary {
  border-color: var(--sj-brand); background: var(--sj-brand); color: var(--sj-surface);
}
.sj-btn--primary:hover {
  border-color: var(--sj-brand); background: color-mix(in srgb, var(--sj-brand) 86%, var(--sj-text));
}
.sj-btn--ghost { border-color: transparent; background: transparent; color: var(--sj-muted); }
.sj-btn--ghost:hover { border-color: transparent; background: var(--sj-surface-2); color: var(--sj-text); }
.sj-btn--sm { height: 29px; padding: 0 10px; font-size: 12px; border-radius: 8px; }
.sj-btn--danger-ghost { color: var(--sj-err); border-color: color-mix(in srgb, var(--sj-err) 28%, var(--sj-line)); background: transparent; }
.sj-btn--danger-ghost:hover { background: color-mix(in srgb, var(--sj-err) 7%, transparent); border-color: color-mix(in srgb, var(--sj-err) 42%, var(--sj-line)); }
.sj-btn--danger {
  color: var(--sj-err); border-color: var(--sj-err);
  background: color-mix(in srgb, var(--sj-err) 10%, transparent);
}
.sj-btn--danger:hover { background: color-mix(in srgb, var(--sj-err) 16%, transparent); border-color: var(--sj-err); }

/* Section headings */
.sj-section { margin-top: 26px; }
.sj-section-head {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 11px;
}
.sj-section-title { margin: 0; font-size: 16px; font-weight: 600; line-height: 1.35; letter-spacing: -0.018em; }
.sj-section-sub { margin: 3px 0 0; color: var(--sj-muted); font-size: 12px; line-height: 1.55; }

/* Followed apps */
.sj-watch-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(214px, 1fr)); gap: 12px; }
.sj-watch-card {
  min-width: 0; padding: 15px 16px 12px; border-radius: 13px;
  border: 1px solid var(--sj-line); background: var(--sj-surface);
  transition: border-color .15s ease, background .15s ease;
}
.sj-watch-card:hover {
  border-color: var(--sj-line-2);
  background: color-mix(in srgb, var(--sj-surface) 95%, var(--sj-brand));
}
.sj-watch-head { display: flex; align-items: center; gap: 10px; min-width: 0; }
.sj-watch-name {
  flex: 1; min-width: 0; font-size: 13.5px; font-weight: 600; line-height: 1.4;
  overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
}
.sj-glyph {
  display: inline-grid; place-items: center; flex: none; border-radius: 10px;
  background: color-mix(in srgb, var(--sj-tone, var(--sj-brand)) 15%, var(--sj-surface-2));
  color: var(--sj-tone, var(--sj-brand)); font-weight: 650; line-height: 1; letter-spacing: -0.02em;
  user-select: none;
}
.sj-star {
  width: 28px; height: 28px; padding: 0; border: 0; border-radius: 8px; flex: none;
  display: inline-grid; place-items: center; cursor: pointer; color: var(--sj-muted); background: transparent;
  transition: background .15s ease, color .15s ease;
}
.sj-star:hover { background: var(--sj-surface-2); color: var(--sj-text); }
.sj-star[aria-pressed="true"] { color: var(--sj-warn); }
.sj-star:disabled { opacity: .4; cursor: default; }
.sj-watch-times { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; margin-top: 11px; }
.sj-watch-time {
  font-size: 22px; line-height: 1.2; font-weight: 650; letter-spacing: -0.035em;
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.sj-watch-share { color: var(--sj-muted); font-size: 11px; white-space: nowrap; }
.sj-watch-foot { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; margin-top: 11px; }
.sj-watch-caption { color: var(--sj-muted); font-size: 10.5px; line-height: 1.4; white-space: nowrap; padding-bottom: 2px; }
.sj-minibars {
  display: flex; align-items: flex-end; gap: 4px; width: 104px; height: 28px; flex: none;
}
.sj-minibar { flex: 1; height: 100%; display: flex; align-items: flex-end; min-width: 0; }
.sj-minibar > span {
  display: block; width: 100%; min-height: 2px; border-radius: 3px 3px 2px 2px;
  background: color-mix(in srgb, var(--sj-brand) 28%, var(--sj-surface-2));
}
.sj-minibar:last-child > span { background: var(--sj-brand); }
.sj-minibar--zero > span { height: 2px !important; background: var(--sj-line-2) !important; }
.sj-watch-empty {
  display: flex; align-items: center; gap: 14px; padding: 17px 19px;
  border: 1px dashed var(--sj-line-2); border-radius: 13px;
  background: color-mix(in srgb, var(--sj-surface) 64%, transparent);
}
.sj-watch-empty-icon {
  width: 40px; height: 40px; border-radius: 12px; flex: none; display: grid; place-items: center;
  background: var(--sj-surface-2); color: var(--sj-muted);
}
.sj-watch-empty-copy { flex: 1; min-width: 0; }
.sj-watch-empty-title { margin: 0; font-size: 13.5px; font-weight: 600; }
.sj-watch-empty-desc { margin: 2px 0 0; color: var(--sj-muted); font-size: 12px; line-height: 1.55; }
.sj-watch-count { margin-left: 2px; color: var(--sj-muted); font-size: 11px; font-weight: 500; }

/* Main columns */
.sj-columns {
  display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(310px, 1fr);
  gap: 16px; align-items: stretch; margin-top: 26px;
}
.sj-columns .sj-section-head { margin-bottom: 2px; }
.sj-apps-card, .sj-history-card { display: flex; flex-direction: column; padding: 20px 22px 16px; }
.sj-card-tools { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.sj-seg {
  display: inline-flex; align-items: center; gap: 2px; padding: 2px;
  border: 1px solid var(--sj-line); border-radius: 9px; background: var(--sj-surface-2);
}
.sj-seg-btn {
  height: 25px; padding: 0 9px; border: 0; border-radius: 7px; background: transparent;
  color: var(--sj-muted); font-size: 11.5px; font-weight: 500; cursor: pointer; white-space: nowrap;
  transition: background .15s ease, color .15s ease;
}
.sj-seg-btn:hover { color: var(--sj-text); }
.sj-seg-btn[aria-pressed="true"] {
  color: var(--sj-text); background: var(--sj-surface);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--sj-text) 10%, transparent);
}
.sj-seg-btn:disabled { opacity: .5; cursor: default; }
.sj-apps-list { display: flex; flex-direction: column; gap: 2px; margin-top: 11px; }
.sj-app-row {
  display: grid; grid-template-columns: 36px minmax(0, 1fr) 28px; gap: 11px;
  align-items: center; padding: 8px; border-radius: 10px; transition: background .14s ease;
}
.sj-app-row:hover { background: var(--sj-surface-2); }
.sj-app-main { min-width: 0; }
.sj-app-line { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.sj-app-identity { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
.sj-app-name {
  min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  font-size: 13.5px; font-weight: 500; line-height: 1.5;
}
.sj-app-detail {
  flex: 0 1 auto; max-width: 150px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  color: var(--sj-muted); font-size: 11px;
}
.sj-app-duration {
  flex: none; font-size: 13px; font-weight: 600; line-height: 1.5; white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.sj-app-track { height: 4px; margin-top: 6px; overflow: hidden; border-radius: 99px; background: var(--sj-surface-2); }
.sj-app-fill {
  display: block; height: 100%; min-width: 2px; border-radius: inherit;
  background: var(--sj-tone, var(--sj-brand)); opacity: .9;
}
.sj-apps-more { display: flex; justify-content: center; margin-top: 10px; }
.sj-apps-more .sj-btn { height: 29px; font-size: 12px; background: transparent; color: var(--sj-muted); }
.sj-apps-more .sj-btn:hover { color: var(--sj-text); background: var(--sj-surface-2); }
.sj-empty {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  flex: 1; gap: 7px; min-height: 250px; padding: 36px 20px 30px; text-align: center;
}
.sj-empty-icon {
  width: 44px; height: 44px; border-radius: 13px; display: grid; place-items: center;
  background: var(--sj-surface-2); color: var(--sj-muted); margin-bottom: 2px;
}
.sj-empty-title { margin: 0; font-size: 14px; font-weight: 600; }
.sj-empty-desc { margin: 0; max-width: 320px; color: var(--sj-muted); font-size: 12.5px; line-height: 1.65; }
.sj-empty .sj-btn { margin-top: 7px; }

/* Daily rhythm chart */
.sj-history-body { display: flex; flex-direction: column; flex: 1; min-height: 0; }
.sj-history-chart {
  display: flex; align-items: stretch; gap: 6px; flex: 1;
  height: 188px; min-height: 188px; margin-top: 18px;
}
.sj-bar-col {
  flex: 1; min-width: 0; height: 100%; padding: 4px 0 0; border: 0; border-radius: 7px;
  background: transparent; display: flex; flex-direction: column; align-items: center;
  cursor: pointer; transition: background .14s ease;
}
.sj-bar-col:hover { background: var(--sj-surface-2); }
.sj-bar-track {
  flex: 1; width: 100%; max-width: 25px; min-height: 0; padding: 0 2px 2px;
  display: flex; align-items: flex-end; border-radius: 5px;
  background: color-mix(in srgb, var(--sj-surface-2) 68%, transparent);
}
.sj-bar-fill {
  display: block; width: 100%; min-height: 2px; border-radius: 4px 4px 2px 2px;
  background: color-mix(in srgb, var(--sj-brand) 40%, var(--sj-surface-2));
  transition: height .3s ease, background .15s ease;
}
.sj-bar-col--active .sj-bar-fill { background: var(--sj-brand); }
.sj-bar-col--empty .sj-bar-fill { height: 2px !important; background: var(--sj-line-2); }
.sj-bar-label {
  min-height: 23px; padding-top: 6px; color: var(--sj-muted); font-size: 10.5px;
  white-space: nowrap; line-height: 1.4;
}
.sj-bar-col--active .sj-bar-label { color: var(--sj-text); font-weight: 600; }
.sj-history-chart--14, .sj-history-chart--30 {
  gap: 4px; overflow-x: auto; overflow-y: hidden; justify-content: flex-start;
  padding: 0 8px 4px; scrollbar-width: thin; scrollbar-color: var(--sj-line-2) transparent;
}
.sj-history-chart--14 .sj-bar-col { flex: 1 0 24px; min-width: 24px; }
.sj-history-chart--30 .sj-bar-col { flex: 0 0 26px; min-width: 26px; }
.sj-history-chart--14 .sj-bar-track, .sj-history-chart--30 .sj-bar-track { max-width: none; padding: 0 2px 2px; }
.sj-history-chart--30 .sj-bar-label { font-size: 10px; }
.sj-history-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 8px 12px; flex-wrap: wrap;
  margin-top: 4px; padding-top: 12px; border-top: 1px solid var(--sj-line);
  color: var(--sj-muted); font-size: 11.5px;
}
.sj-history-stats { display: flex; align-items: center; gap: 5px 13px; flex-wrap: wrap; min-width: 0; }
.sj-history-stat { white-space: nowrap; }
.sj-history-stat strong { color: var(--sj-text); font-weight: 600; font-variant-numeric: tabular-nums; }
.sj-history-hint { font-size: 10.5px; white-space: nowrap; }

/* Footer */
.sj-footer {
  display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 5px 16px;
  margin-top: 24px; color: var(--sj-muted); font-size: 11px; line-height: 1.5;
}
.sj-footer-item { display: inline-flex; align-items: center; gap: 5px; }

/* Loading and full-page error states */
.sj-statepage {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  min-height: 100%; gap: 10px; padding: 70px 24px; text-align: center; color: var(--sj-text);
}
.sj-statepage .sj-state-icon {
  width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center;
  background: var(--sj-surface-2); color: var(--sj-muted); margin-bottom: 2px;
}
.sj-statepage h2 { margin: 0; font-size: 17px; font-weight: 600; letter-spacing: -0.02em; }
.sj-statepage p { margin: 0; max-width: 360px; color: var(--sj-muted); font-size: 12.5px; line-height: 1.65; }
.sj-statepage .sj-btn { margin-top: 8px; }
.sj-spinner {
  width: 24px; height: 24px; border-radius: 50%;
  border: 2px solid var(--sj-line-2); border-top-color: var(--sj-brand);
  animation: sj-spin .8s linear infinite; margin-bottom: 6px;
}

/* Modals */
.sj-overlay {
  position: fixed; inset: 0; z-index: 1000; display: flex; align-items: center; justify-content: center;
  padding: 24px; background: color-mix(in srgb, var(--dsw-alias-bg-base) 62%, transparent);
  backdrop-filter: blur(3px); animation: sj-fade-in .14s ease-out;
}
.sj-modal {
  width: min(552px, 100%); max-height: min(84vh, 820px); min-height: 0;
  display: flex; flex-direction: column; overflow: hidden; outline: none;
  background: var(--dsw-alias-bg-overlay); color: var(--sj-text);
  border: 1px solid var(--sj-line-2); border-radius: 16px;
  box-shadow: 0 24px 70px color-mix(in srgb, var(--sj-label-primary) 20%, transparent);
  animation: sj-modal-in .18s ease-out;
}
.sj-page .sj-modal:focus, .sj-page .sj-modal:focus-visible { outline: none; }
.sj-modal--settings { width: min(588px, 100%); }
.sj-modal-head {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 16px;
  padding: 21px 24px 12px; flex: none;
}
.sj-modal-title { margin: 0; font-size: 18px; font-weight: 600; line-height: 1.4; letter-spacing: -0.022em; }
.sj-modal-sub { margin: 4px 0 0; color: var(--sj-muted); font-size: 12.5px; line-height: 1.6; }
.sj-modal .sj-iconbtn { margin-top: -3px; margin-right: -5px; }
.sj-modal-body { flex: 1; min-height: 0; overflow-y: auto; padding: 2px 24px 12px; }
.sj-modal-foot {
  flex: none; display: flex; align-items: center; justify-content: space-between; gap: 14px;
  padding: 13px 24px 17px; border-top: 1px solid var(--sj-line);
}
.sj-modal-foot-note {
  display: flex; align-items: flex-start; gap: 7px; min-width: 0;
  color: var(--sj-muted); font-size: 11.5px; line-height: 1.55;
}
.sj-modal-foot-note .sj-icon { margin-top: 1px; }
.sj-pick-list { display: flex; flex-direction: column; gap: 1px; }
.sj-pick-row {
  display: flex; align-items: center; gap: 11px; padding: 8px;
  border-radius: 11px; transition: background .14s ease;
}
.sj-pick-row:hover { background: var(--sj-surface-2); }
.sj-pick-main { flex: 1; min-width: 0; }
.sj-pick-name { font-size: 13.5px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sj-pick-detail { margin-top: 1px; color: var(--sj-muted); font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sj-pick-btn {
  display: inline-flex; align-items: center; gap: 5px; flex: none; height: 29px;
  padding: 0 10px; border-radius: 8px; border: 1px solid var(--sj-line);
  background: var(--sj-surface-2); color: var(--sj-text); font-size: 12px; font-weight: 500;
  white-space: nowrap; cursor: pointer; transition: background .15s ease, border-color .15s ease, color .15s ease;
}
.sj-pick-btn:hover { border-color: var(--sj-line-2); }
.sj-pick-btn[aria-pressed="true"] {
  color: var(--sj-brand); border-color: color-mix(in srgb, var(--sj-brand) 38%, var(--sj-line));
  background: color-mix(in srgb, var(--sj-brand) 10%, transparent);
}
.sj-pick-btn:disabled { opacity: .48; cursor: default; }
.sj-pick-list-head {
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  padding: 6px 8px 7px; color: var(--sj-muted); font-size: 11.5px;
}
.sj-pick-empty {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 7px; padding: 30px 16px 34px; text-align: center;
}
.sj-pick-limit {
  margin: 2px 8px 8px; padding: 8px 10px; border-radius: 9px;
  border: 1px solid color-mix(in srgb, var(--sj-warn) 28%, var(--sj-line));
  background: color-mix(in srgb, var(--sj-warn) 7%, transparent);
  color: var(--sj-muted); font-size: 11.5px; line-height: 1.55;
}
.sj-set-section { padding: 15px 0; border-top: 1px solid var(--sj-line); }
.sj-set-section:first-child { border-top: 0; padding-top: 3px; }
.sj-set-title { margin: 0 0 10px; color: var(--sj-muted); font-size: 11.5px; font-weight: 600; letter-spacing: .035em; }
.sj-set-row { display: flex; align-items: center; justify-content: space-between; gap: 18px; }
.sj-set-copy { min-width: 0; }
.sj-set-label { margin: 0; font-size: 13.5px; font-weight: 500; line-height: 1.45; }
.sj-set-desc { margin: 3px 0 0; color: var(--sj-muted); font-size: 12px; line-height: 1.6; }
.sj-switch {
  position: relative; flex: none; width: 40px; height: 24px; padding: 3px;
  border: 0; border-radius: 999px; background: var(--sj-line-2); cursor: pointer;
  transition: background .16s ease;
}
.sj-switch[aria-checked="true"] { background: var(--sj-brand); }
.sj-switch:disabled { opacity: .5; cursor: default; }
.sj-switch-knob {
  display: block; width: 18px; height: 18px; border-radius: 50%; background: var(--sj-surface);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--sj-label-primary) 24%, transparent);
  transition: transform .16s ease;
}
.sj-switch[aria-checked="true"] .sj-switch-knob { transform: translateX(16px); }
.sj-idle-block { margin-top: 13px; }
.sj-idle-options { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 9px; }
.sj-idle-opt {
  height: 29px; padding: 0 11px; border-radius: 8px; border: 1px solid var(--sj-line);
  background: transparent; color: var(--sj-muted); font-size: 12px; cursor: pointer;
  white-space: nowrap; transition: background .15s ease, border-color .15s ease, color .15s ease;
}
.sj-idle-opt:hover { color: var(--sj-text); border-color: var(--sj-line-2); }
.sj-idle-opt[aria-pressed="true"] {
  color: var(--sj-brand); border-color: var(--sj-brand);
  background: color-mix(in srgb, var(--sj-brand) 9%, transparent); font-weight: 600;
}
.sj-idle-opt:disabled { opacity: .5; cursor: default; }
.sj-privacy-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
.sj-privacy-list li { position: relative; padding-left: 13px; color: var(--sj-muted); font-size: 12px; line-height: 1.65; }
.sj-privacy-list li::before {
  content: ''; position: absolute; left: 1px; top: .7em; width: 4px; height: 4px;
  border-radius: 50%; background: var(--sj-brand); opacity: .68;
}
.sj-data-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-top: 11px; }
.sj-confirm {
  margin-top: 11px; padding: 12px 13px; border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--sj-err) 32%, var(--sj-line));
  background: color-mix(in srgb, var(--sj-err) 7%, transparent);
}
.sj-confirm-title { margin: 0; font-size: 13px; font-weight: 600; line-height: 1.5; }
.sj-confirm-desc { margin: 4px 0 10px; color: var(--sj-muted); font-size: 12px; line-height: 1.6; }
.sj-confirm-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.sj-about { margin: 8px 0 0; color: var(--sj-muted); font-size: 11.5px; line-height: 1.6; }

/* Toast */
.sj-toast {
  position: fixed; left: 50%; bottom: 26px; z-index: 1100; max-width: calc(100vw - 32px);
  transform: translateX(-50%); display: flex; align-items: center; gap: 8px;
  padding: 9px 14px; border-radius: 10px; background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-bg-layer-1); font-size: 12.5px; line-height: 1.45;
  box-shadow: 0 10px 30px color-mix(in srgb, var(--sj-text) 24%, transparent);
  animation: sj-toast-in .18s ease-out;
}
.sj-toast--error .sj-icon { color: var(--sj-err); }

/* Motion */
@keyframes sj-pulse { 0% { transform: scale(.45); opacity: .72; } 72%, 100% { transform: scale(1.55); opacity: 0; } }
@keyframes sj-soft-pulse { 0%, 100% { opacity: .45; } 50% { opacity: 1; } }
@keyframes sj-spin { to { transform: rotate(360deg); } }
@keyframes sj-fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes sj-modal-in { from { opacity: 0; transform: translateY(8px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes sj-toast-in { from { opacity: 0; transform: translate(-50%, 8px); } to { opacity: 1; transform: translate(-50%, 0); } }

/* Responsive container layout, using the panel's own width, not the window's. */
@container (max-width: 920px) {
  .sj-hero { grid-template-columns: minmax(0, 1.6fr) minmax(232px, .68fr); }
  .sj-columns { grid-template-columns: 1fr; }
  .sj-legend { max-width: 46%; }
  .sj-legend-item:nth-child(n+3) { display: none; }
  .sj-history-chart { height: 178px; min-height: 178px; }
}
@container (max-width: 700px) {
  .sj-inner { padding: 24px 20px 34px; }
  .sj-hero { grid-template-columns: 1fr; }
  .sj-now-card { min-height: 0; }
  .sj-hero-card { min-height: 260px; }
  .sj-legend { display: none; }
  .sj-watch-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .sj-app-detail { max-width: 100px; }
  .sj-section-head { align-items: flex-start; }
  .sj-tagline { max-width: 270px; }
  .sj-card { padding: 19px 18px; }
  .sj-hero-card { padding: 20px 18px 16px; }
  .sj-apps-card, .sj-history-card { padding: 19px 16px 14px; }
  .sj-history-hint { display: none; }
}
@container (max-width: 480px) {
  .sj-inner { padding: 20px 14px 30px; }
  .sj-top { flex-wrap: wrap; gap: 10px 12px; }
  .sj-brandmark { width: 36px; height: 36px; border-radius: 11px; }
  .sj-brandtext h1 { font-size: 19px; }
  .sj-tagline { display: none; }
  .sj-top-actions { margin-left: auto; }
  .sj-status { height: 28px; padding: 0 9px; font-size: 11px; }
  .sj-daterow { margin: 12px 1px 16px; }
  .sj-date-label { font-size: 14px; }
  .sj-date-tag { display: none; }
  .sj-hero-total { font-size: 36px; }
  .sj-hero-card { min-height: 244px; }
  .sj-watch-grid { grid-template-columns: 1fr; }
  .sj-watch-card { padding: 13px 14px 11px; }
  .sj-watch-empty { align-items: flex-start; flex-wrap: wrap; padding: 14px; }
  .sj-watch-empty .sj-btn { margin-left: 54px; }
  .sj-section-head { flex-wrap: wrap; }
  .sj-apps-card .sj-section-head { align-items: flex-end; }
  .sj-app-detail { display: none; }
  .sj-app-row { grid-template-columns: 34px minmax(0, 1fr) 28px; gap: 9px; padding: 7px 4px; }
  .sj-now-bottom { align-items: flex-start; flex-direction: column; }
  .sj-now-actions { width: 100%; }
  .sj-now-actions .sj-btn { flex: 1; }
  .sj-bar-label { font-size: 10px; }
  .sj-history-chart { gap: 4px; height: 168px; min-height: 168px; }
}
@container (max-width: 360px) {
  .sj-status { font-size: 10.5px; padding: 0 8px; gap: 5px; }
  .sj-hero-total { font-size: 32px; }
  .sj-apps-card .sj-card-tools { gap: 6px; }
  .sj-bar-label { font-size: 9.5px; }
}
@media (prefers-reduced-motion: reduce) {
  .sj-page *, .sj-page *::before, .sj-page *::after {
    animation-duration: .01ms !important; animation-iteration-count: 1 !important;
    transition-duration: .01ms !important; scroll-behavior: auto !important;
  }
}
/* The dialog overlay is fixed to the viewport, not the content container. */
@media (max-width: 640px) {
  .sj-overlay { padding: 12px; align-items: flex-end; }
  .sj-modal { width: 100%; max-height: 90vh; border-radius: 16px 16px 13px 13px; }
  .sj-modal-head { padding: 18px 18px 10px; }
  .sj-modal-body { padding: 2px 18px 10px; }
  .sj-modal-foot { padding: 12px 18px 15px; flex-wrap: wrap; }
  .sj-modal-foot-note { flex-basis: 100%; }
  .sj-modal-foot .sj-btn { flex: 1; }
}
`

    // ---------------------------------------------------------------------
    // Hooks, modal basics and the overview cards
    // ---------------------------------------------------------------------

    function useLanguage(localeService) {
      const [, setTick] = useState(0)
      useEffect(() => {
        if (!localeService || typeof localeService.subscribe !== 'function') return undefined
        return localeService.subscribe(() => setTick((value) => value + 1))
      }, [localeService])
      let active = 'zh'
      try {
        const snapshot =
          typeof localeService?.getSnapshot === 'function'
            ? localeService.getSnapshot()
            : typeof localeService?.getLocale === 'function'
              ? localeService.getLocale()
              : null
        if (snapshot && typeof snapshot === 'object') {
          active = snapshot.active || snapshot.locale || snapshot.id || 'zh'
        } else if (typeof snapshot === 'string') {
          active = snapshot
        }
      } catch {
        active = 'zh'
      }
      return String(active).toLowerCase().startsWith('en') ? 'en' : 'zh'
    }

    function useModalFocus(open, onClose, panelRef) {
      useEffect(() => {
        if (!open || typeof document === 'undefined') return undefined
        const previous = document.activeElement
        const focusTimer = setTimeout(() => {
          try {
            panelRef.current?.focus?.({ preventScroll: true })
          } catch {
            panelRef.current?.focus?.()
          }
        }, 0)
        const getFocusable = () => {
          const root = panelRef.current
          if (!root) return []
          return Array.from(
            root.querySelectorAll(
              'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((node) => node.getClientRects().length > 0 && !node.hasAttribute('inert'))
        }
        const onFocusIn = (event) => {
          const root = panelRef.current
          if (!root) return
          const target = event.target
          if (target && (target === root || root.contains(target))) return
          const first = getFocusable()[0]
          try {
            ;(first || root).focus({ preventScroll: true })
          } catch {
            ;(first || root).focus?.()
          }
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            onClose()
            return
          }
          if (event.key !== 'Tab') return
          const root = panelRef.current
          if (!root) return
          const focusable = getFocusable()
          if (focusable.length === 0) {
            event.preventDefault()
            root.focus()
            return
          }
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          const active = document.activeElement
          if (event.shiftKey) {
            if (active === first || active === root || !root.contains(active)) {
              event.preventDefault()
              last.focus()
            }
          } else if (active === last || !root.contains(active)) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        document.addEventListener('focusin', onFocusIn, true)
        return () => {
          clearTimeout(focusTimer)
          document.removeEventListener('keydown', onKeyDown, true)
          document.removeEventListener('focusin', onFocusIn, true)
          if (previous && typeof previous.focus === 'function') {
            try {
              previous.focus({ preventScroll: true })
            } catch {
              try {
                previous.focus()
              } catch {
                // The trigger may have been removed while the dialog was open.
              }
            }
          }
        }
      }, [open, onClose, panelRef])
    }

    function Modal({ open, onClose, labelledBy, dialogClass = '', children }) {
      const panelRef = useRef(null)
      useModalFocus(open, onClose, panelRef)
      if (!open) return null
      return h(
        'div',
        {
          className: 'sj-overlay',
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) onClose()
          },
        },
        h(
          'div',
          {
            ref: panelRef,
            className: `sj-modal ${dialogClass}`.trim(),
            role: 'dialog',
            'aria-modal': 'true',
            'aria-labelledby': labelledBy,
            tabIndex: -1,
          },
          children,
        ),
      )
    }

    function Segmented({ value, options, onChange, label, disabled = false }) {
      return h(
        'div',
        { className: 'sj-seg', role: 'group', 'aria-label': label },
        ...options.map((option) =>
          h(
            'button',
            {
              key: String(option.value),
              type: 'button',
              className: 'sj-seg-btn',
              'aria-pressed': value === option.value,
              disabled,
              onClick: () => {
                if (value !== option.value) onChange(option.value)
              },
            },
            option.label,
          ),
        ),
      )
    }

    function Toast({ toast }) {
      if (!toast) return null
      return h(
        'div',
        {
          className: `sj-toast${toast.kind === 'error' ? ' sj-toast--error' : ''}`,
          role: 'status',
          'aria-live': 'polite',
        },
        h(Icon, { name: toast.kind === 'error' ? 'info' : 'check', size: 15 }),
        h('span', null, toast.text),
      )
    }

    function HeroCard({ snapshot, t, language, hovered, setHovered }) {
      const isToday = snapshot.selectedDate === snapshot.today
      const apps = snapshot.apps
      const total = snapshot.summary.selectedTotalMs
      const dayLength = Math.max(1, snapshot.dayEnd - snapshot.dayStart)
      const parts = durationParts(total)
      const totalLabel = durationString(total, t)
      const top = apps[0]
      const legend = apps.slice(0, 3)
      const legendRest = apps.length - legend.length
      const nowOffset = snapshot.generatedAt - snapshot.dayStart
      const showNow = isToday && nowOffset >= 0 && nowOffset <= dayLength

      const blocks = snapshot.timeline.map((interval, index) => {
        const left = Math.max(0, Math.min(100, ((interval.start - snapshot.dayStart) / dayLength) * 100))
        const right = Math.max(0, Math.min(100, ((interval.end - snapshot.dayStart) / dayLength) * 100))
        const width = Math.max(0.22, right - left)
        const blockLabel = tf(t, 'hero.captionHover', {
          name: interval.name,
          range: ribbonRange(interval, snapshot),
          duration: durationString(interval.durationMs, t, { short: true }),
        })
        return h('span', {
          key: `${interval.key}:${interval.start}:${interval.end}:${index}`,
          role: 'img',
          tabIndex: 0,
          className: `sj-ribbon-block sj-tone-${normalizeTone(interval.tone)}`,
          style: { left: `${left}%`, width: `${width}%` },
          'aria-label': blockLabel,
          title: blockLabel,
          onMouseEnter: () => setHovered(interval),
          onFocus: () => setHovered(interval),
          onBlur: () => setHovered(null),
        })
      })

      let caption =
        snapshot.timeline.length === 0
          ? t(isToday ? 'hero.ribbonEmpty' : 'hero.ribbonEmptyPast')
          : t('hero.captionEmpty')
      if (hovered) {
        caption = tf(t, 'hero.captionHover', {
          name: hovered.name,
          range: ribbonRange(hovered, snapshot),
          duration: durationString(hovered.durationMs, t, { short: true }),
        })
      }

      return h(
        'section',
        { className: 'sj-card sj-hero-card', 'aria-label': isToday ? t('hero.today') : t('hero.day') },
        h(
          'div',
          { className: 'sj-hero-top' },
          h('span', { className: 'sj-eyebrow' }, isToday ? t('hero.today') : t('hero.day')),
          apps.length > 0
            ? h('span', { className: 'sj-hero-count' }, tf(t, 'hero.countShort', { n: apps.length }))
            : null,
        ),
        h(
          'div',
          { className: 'sj-hero-total', role: 'text', 'aria-label': totalLabel },
          ...parts.map((part, index) =>
            part.kind === 'num'
              ? h('span', { key: `n-${index}`, className: 'sj-total-num' }, part.value)
              : h('span', { key: `u-${index}`, className: 'sj-total-unit' }, tf(t, part.key)),
          ),
        ),
        h(
          'div',
          { className: 'sj-hero-meta' },
          top
            ? [
                h('span', { key: 'longest' }, t('hero.longest')),
                h('span', { key: 'dot', className: 'sj-meta-dot', 'aria-hidden': 'true' }),
                h('span', { key: 'name', className: 'sj-meta-name', title: top.name }, top.name),
              ]
            : h('span', null, t('hero.noApps')),
        ),
        h(
          'div',
          { className: 'sj-ribbon-zone' },
          h(
            'div',
            {
              className: 'sj-ribbon',
              role: 'group',
              'aria-label': isToday ? t('hero.today') : t('hero.day'),
              onMouseLeave: () => setHovered(null),
            },
            ...blocks,
            showNow
              ? h('span', {
                  className: 'sj-ribbon-now',
                  style: { left: `${Math.max(0, Math.min(100, (nowOffset / dayLength) * 100))}%` },
                  'aria-hidden': 'true',
                })
              : null,
          ),
          h(
            'div',
            { className: 'sj-ribbon-ticks', 'aria-hidden': 'true' },
            ...['00:00', '06:00', '12:00', '18:00', '24:00'].map((label) =>
              h('span', { key: label }, label),
            ),
          ),
          h(
            'div',
            { className: 'sj-ribbon-foot' },
            h(
              'span',
              {
                className: `sj-ribbon-caption${hovered ? ' sj-ribbon-caption--hover' : ''}`,
                title: caption,
              },
              caption,
            ),
            legend.length > 0
              ? h(
                  'div',
                  { className: 'sj-legend', 'aria-hidden': 'true' },
                  ...legend.map((app) =>
                    h(
                      'span',
                      { key: app.key, className: `sj-legend-item sj-tone-${normalizeTone(app.tone)}` },
                      h('span', { className: 'sj-legend-dot' }),
                      h('span', { className: 'sj-legend-name' }, app.name),
                    ),
                  ),
                  legendRest > 0
                    ? h('span', { className: 'sj-legend-more' }, tf(t, 'hero.legendMore', { n: legendRest }))
                    : null,
                )
              : null,
          ),
        ),
      )
    }

    function NowCard({
      snapshot,
      t,
      busy,
      effective,
      onTogglePause,
      onToggleWatch,
      onRetry,
      onReconnect,
    }) {
      const status = snapshot.status
      const current = status.current
      const activeSince = status.activeSince
      let kind = 'none'
      let title = t('now.noAppTitle')
      let description = t('now.noAppDesc')
      let icon = 'moon'
      let iconClass = 'sj-now-icon--muted'
      let secondary = ''
      const actions = []

      if (effective === 'unsupported') {
        kind = 'unsupported'
        title = t('now.unsupportedTitle')
        description = t('now.unsupportedDesc')
        icon = 'info'
        iconClass = 'sj-now-icon--muted'
      } else if (effective === 'error') {
        kind = 'error'
        title = t('now.errorTitle')
        description = t('now.errorDesc')
        icon = 'refresh'
        iconClass = 'sj-now-icon--error'
        actions.push(
          h(
            'button',
            {
              key: 'retry',
              type: 'button',
              className: 'sj-btn sj-btn--primary sj-btn--sm',
              disabled: Boolean(busy),
              onClick: onRetry,
            },
            h(Icon, { name: 'refresh', size: 14 }),
            t('now.retry'),
          ),
        )
      } else if (effective === 'paused') {
        kind = 'paused'
        title = t('now.pausedTitle')
        description = current
          ? `${t('now.pausedDesc')} ${tf(t, 'now.currentFront', { name: current.name })}`
          : t('now.pausedDesc')
        icon = 'pause'
        iconClass = 'sj-now-icon--warn'
        actions.push(
          h(
            'button',
            {
              key: 'resume',
              type: 'button',
              className: 'sj-btn sj-btn--primary sj-btn--sm',
              disabled: Boolean(busy),
              onClick: onTogglePause,
            },
            h(Icon, { name: 'play', size: 13 }),
            t('now.resume'),
          ),
        )
      } else if (effective === 'idle') {
        kind = 'idle'
        title = t('now.idleTitle')
        description = tf(t, 'now.idleDesc', {
          minutes: Math.max(1, Math.round(snapshot.settings.idleThresholdMs / 60000)),
        })
        icon = 'moon'
        iconClass = 'sj-now-icon--muted'
        secondary = current ? tf(t, 'now.currentFront', { name: current.name }) : ''
        if (current) {
          actions.push(
            h(
              'button',
              {
                key: 'follow',
                type: 'button',
                className: 'sj-btn sj-btn--ghost sj-btn--sm',
                disabled: Boolean(busy),
                'aria-pressed': current.watched === true,
                'aria-label': tf(t, current.watched ? 'now.unfollow' : 'now.focus'),
                onClick: () => onToggleWatch(current),
              },
              h(Icon, { name: current.watched ? 'starFilled' : 'star', size: 14 }),
              current.watched ? t('now.focused') : t('now.focus'),
            ),
          )
        }
        actions.push(
          h(
            'button',
            {
              key: 'pause',
              type: 'button',
              className: 'sj-btn sj-btn--sm',
              disabled: Boolean(busy),
              onClick: onTogglePause,
            },
            h(Icon, { name: 'pause', size: 13 }),
            t('now.pause'),
          ),
        )
      } else if (effective === 'starting') {
        kind = 'starting'
        title = t('now.starting')
        description = t('now.startingDesc')
        icon = 'clock'
        iconClass = ''
      } else if (effective === 'stale') {
        kind = 'stale'
        title = t('now.staleTitle')
        description = t('now.staleDesc')
        icon = 'clock'
        iconClass = 'sj-now-icon--muted'
      } else if (effective === 'offline') {
        kind = 'offline'
        title = t('now.offlineTitle')
        description = t('now.offlineDesc')
        icon = 'refresh'
        iconClass = 'sj-now-icon--error'
        actions.push(
          h(
            'button',
            {
              key: 'reconnect',
              type: 'button',
              className: 'sj-btn sj-btn--primary sj-btn--sm',
              disabled: Boolean(busy),
              onClick: onReconnect,
            },
            h(Icon, { name: 'refresh', size: 14 }),
            t('banner.offlineRetry'),
          ),
        )
      } else if (effective === 'current' && current) {
        kind = 'current'
        title = current.name
        description = activeSince ? '' : t('now.runningDesc')
        actions.push(
          h(
            'button',
            {
              key: 'follow',
              type: 'button',
              className: 'sj-btn sj-btn--ghost sj-btn--sm',
              disabled: Boolean(busy),
              'aria-pressed': current.watched === true,
              'aria-label': tf(t, current.watched ? 'now.unfollow' : 'now.focus'),
              onClick: () => onToggleWatch(current),
            },
            h(Icon, { name: current.watched ? 'starFilled' : 'star', size: 14 }),
            current.watched ? t('now.focused') : t('now.focus'),
          ),
        )
        actions.push(
          h(
            'button',
            {
              key: 'pause',
              type: 'button',
              className: 'sj-btn sj-btn--sm',
              disabled: Boolean(busy),
              onClick: onTogglePause,
            },
            h(Icon, { name: 'pause', size: 13 }),
            t('now.pause'),
          ),
        )
      }

      const streakMs = kind === 'current' && activeSince ? Math.max(0, snapshot.generatedAt - activeSince) : 0
      const streakLabel =
        streakMs < 5000
          ? t('now.streakStart')
          : streakMs < 60000
            ? tf(t, 'now.streakSeconds', { s: Math.floor(streakMs / 1000) })
            : tf(t, 'now.streak', { duration: durationString(streakMs, t, { short: true }) })

      return h(
        'aside',
        { className: 'sj-card sj-now-card' },
        h(
          'div',
          { className: 'sj-now-head' },
          h('span', { className: 'sj-eyebrow' }, t('now.label')),
          kind === 'current'
            ? h('span', { className: 'sj-hero-count' }, tf(t, 'status.recording'))
            : null,
        ),
        h(
          'div',
          { className: 'sj-now-body' },
          kind === 'current' && current
            ? h(AppGlyph, { app: current, size: 44 })
            : h('span', { className: `sj-now-icon ${iconClass}`.trim() }, h(Icon, { name: icon, size: 20 })),
          h(
            'div',
            { className: 'sj-now-copy' },
            h(
              'h2',
              { className: `sj-now-title${kind === 'current' ? ' sj-now-title--app' : ''}` },
              title,
            ),
            kind === 'current' && activeSince
              ? h(
                  'span',
                  { className: 'sj-now-streak' },
                  h('span', { className: 'sj-now-streak-dot', 'aria-hidden': 'true' }),
                  streakLabel,
                )
              : description
                ? h('p', { className: 'sj-now-desc' }, description)
                : null,
            secondary ? h('p', { className: 'sj-now-desc' }, secondary) : null,
          ),
        ),
        actions.length > 0
          ? h('div', { className: 'sj-now-bottom' }, h('div', { className: 'sj-now-actions' }, ...actions))
          : null,
        h(
          'div',
          { className: 'sj-now-privacy' },
          h(Icon, { name: 'shield', size: 12 }),
          h('span', null, t('now.privacy')),
        ),
      )
    }

    function WatchCard({ app, t, language, isToday, busy, onToggleWatch }) {
      const seven = Array.isArray(app.sevenDays) ? app.sevenDays : []
      const maxMs = Math.max(1, ...seven.map((day) => day.ms || 0))
      const share = tf(t, isToday ? 'watch.todayShare' : 'watch.dayShare', {
        pct: percentString(app.share),
      })
      const removeLabel = tf(t, 'watch.remove', { name: app.name })
      const sevenLabel = tf(t, 'watch.sevenAria', {
        days: seven
          .map((day) =>
            tf(t, 'history.aria', {
              date: dayLabel(day.date, language, true),
              duration: durationString(Math.max(0, Number(day.ms) || 0), t, { short: true }),
            }),
          )
          .join(language === 'en' ? ', ' : '、'),
      })
      return h(
        'article',
        { className: 'sj-watch-card' },
        h(
          'div',
          { className: 'sj-watch-head' },
          h(AppGlyph, { app, size: 32 }),
          h('span', { className: 'sj-watch-name', title: app.name }, app.name),
          h(
            'button',
            {
              type: 'button',
              className: 'sj-star',
              'aria-pressed': true,
              'aria-label': removeLabel,
              title: removeLabel,
              disabled: Boolean(busy),
              onClick: () => onToggleWatch(app),
            },
            h(Icon, { name: 'starFilled', size: 16 }),
          ),
        ),
        h(
          'div',
          { className: 'sj-watch-times' },
          h(
            'span',
            { className: 'sj-watch-time' },
            durationString(app.ms, t, { short: true }),
          ),
          h('span', { className: 'sj-watch-share' }, app.ms > 0 ? share : t('watch.noTime')),
        ),
        h(
          'div',
          { className: 'sj-watch-foot' },
          h('span', { className: 'sj-watch-caption' }, t('watch.sevenTitle')),
          h(
            'div',
            { className: 'sj-minibars', role: 'img', 'aria-label': sevenLabel },
            ...seven.map((day) => {
              const value = Math.max(0, Number(day.ms) || 0)
              const barTitle = tf(t, 'history.aria', {
                date: dayLabel(day.date, language, true),
                duration: durationString(value, t, { short: true }),
              })
              return h(
                'span',
                {
                  key: day.date,
                  className: `sj-minibar${value <= 0 ? ' sj-minibar--zero' : ''}`,
                  title: barTitle,
                  'aria-hidden': 'true',
                },
                h('span', {
                  style: {
                    height:
                      value > 0 ? `${Math.max(8, Math.round((value / maxMs) * 100))}%` : '2px',
                  },
                }),
              )
            }),
          ),
        ),
      )
    }

    function WatchSection({
      snapshot,
      t,
      language,
      busy,
      onOpenApps,
      onToggleWatch,
    }) {
      const isToday = snapshot.selectedDate === snapshot.today
      const watched = snapshot.watchlist
      const count = snapshot.watchlist.length

      return h(
        'section',
        { className: 'sj-section sj-watch-section' },
        h(
          'div',
          { className: 'sj-section-head' },
          h(
            'div',
            null,
            h('h2', { className: 'sj-section-title' }, t('watch.title')),
            h('p', { className: 'sj-section-sub' }, t('watch.subtitle')),
          ),
          h(
            'button',
            { type: 'button', className: 'sj-btn sj-btn--sm', onClick: onOpenApps },
            h(Icon, { name: 'settings', size: 14 }),
            t('watch.manage'),
            count > 0
              ? h(
                  'span',
                  { className: 'sj-watch-count' },
                  `${count}/${snapshot.limits.maxWatched}`,
                )
              : null,
          ),
        ),
        watched.length === 0
          ? h(
              'div',
              { className: 'sj-watch-empty' },
              h(
                'span',
                { className: 'sj-watch-empty-icon' },
                h(Icon, { name: 'star', size: 19 }),
              ),
              h(
                'div',
                { className: 'sj-watch-empty-copy' },
                h('p', { className: 'sj-watch-empty-title' }, t('watch.emptyTitle')),
                h('p', { className: 'sj-watch-empty-desc' }, t('watch.emptyDesc')),
              ),
              h(
                'button',
                { type: 'button', className: 'sj-btn sj-btn--sm', onClick: onOpenApps },
                h(Icon, { name: 'plus', size: 14 }),
                t('watch.emptyAction'),
              ),
            )
          : h(
              'div',
              { className: 'sj-watch-grid' },
              ...watched.map((app) =>
                h(WatchCard, {
                  key: app.key,
                  app,
                  t,
                  language,
                  isToday,
                  busy,
                  onToggleWatch,
                }),
              ),
            ),
      )
    }

    function AppRow({ app, t, busy, onToggleWatch }) {
      const name = app.name
      const toggleLabel = tf(t, app.watched ? 'watch.remove' : 'watch.add', { name })
      return h(
        'div',
        { className: `sj-app-row sj-tone-${normalizeTone(app.tone)}` },
        h(AppGlyph, { app, size: 36 }),
        h(
          'div',
          { className: 'sj-app-main' },
          h(
            'div',
            { className: 'sj-app-line' },
            h(
              'div',
              { className: 'sj-app-identity' },
              h('span', { className: 'sj-app-name', title: name }, name),
              app.detail
                ? h('span', { className: 'sj-app-detail', title: app.detail }, app.detail)
                : null,
            ),
            h(
              'span',
              { className: 'sj-app-duration' },
              durationString(app.ms, t, { short: true }),
            ),
          ),
          h(
            'div',
            { className: 'sj-app-track', 'aria-hidden': 'true' },
            h('span', {
              className: 'sj-app-fill',
              style: { width: `${Math.max(2, Math.min(100, app.share * 100))}%` },
            }),
          ),
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'sj-star',
            'aria-pressed': app.watched === true,
            'aria-label': toggleLabel,
            title: toggleLabel,
            disabled: Boolean(busy),
            onClick: () => onToggleWatch(app),
          },
          h(Icon, { name: app.watched ? 'starFilled' : 'star', size: 16 }),
        ),
      )
    }

    function AppsCard({
      snapshot,
      t,
      language,
      filter,
      setFilter,
      showAll,
      setShowAll,
      busy,
      onToggleWatch,
      onBackToday,
    }) {
      const isToday = snapshot.selectedDate === snapshot.today
      const rows = snapshot.apps.filter((app) => filter === 'all' || app.watched)
      const visible = showAll ? rows : rows.slice(0, 7)
      const subtitle = isToday
        ? t('apps.subtitleToday')
        : tf(t, 'apps.subtitleDay', { date: shortDate(snapshot.selectedDate, language) })

      let body
      if (rows.length === 0) {
        const isFilteredEmpty = snapshot.apps.length > 0 && filter === 'watched'
        const title = isFilteredEmpty ? t('apps.emptyWatchedTitle') : t('apps.emptyTitle')
        const description = isFilteredEmpty
          ? t('apps.emptyWatchedDesc')
          : isToday
            ? t('apps.emptyToday')
            : t('apps.emptyPast')
        body = h(
          'div',
          { className: 'sj-empty' },
          h(
            'span',
            { className: 'sj-empty-icon' },
            h(Icon, { name: isFilteredEmpty ? 'star' : 'pie', size: 20 }),
          ),
          h('p', { className: 'sj-empty-title' }, title),
          h('p', { className: 'sj-empty-desc' }, description),
          !isToday && !isFilteredEmpty
            ? h(
                'button',
                { type: 'button', className: 'sj-btn sj-btn--sm', onClick: onBackToday },
                t('apps.backToday'),
              )
            : null,
        )
      } else {
        body = h(
          React.Fragment,
          null,
          h(
            'div',
            { className: 'sj-apps-list' },
            ...visible.map((app) =>
              h(AppRow, {
                key: app.key,
                app,
                t,
                busy,
                onToggleWatch,
              }),
            ),
          ),
          rows.length > 7
            ? h(
                'div',
                { className: 'sj-apps-more' },
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'sj-btn sj-btn--sm',
                    onClick: () => setShowAll(!showAll),
                  },
                  showAll ? t('apps.showLess') : tf(t, 'apps.showAll', { n: rows.length }),
                ),
              )
            : null,
        )
      }

      return h(
        'section',
        { className: 'sj-card sj-apps-card' },
        h(
          'div',
          { className: 'sj-section-head' },
          h(
            'div',
            null,
            h('h2', { className: 'sj-section-title' }, t('apps.title')),
            h('p', { className: 'sj-section-sub' }, subtitle),
          ),
          h(
            'div',
            { className: 'sj-card-tools' },
            h(Segmented, {
              value: filter,
              onChange: (value) => {
                setFilter(value)
                setShowAll(false)
              },
              label: t('apps.title'),
              options: [
                { value: 'all', label: t('apps.all') },
                { value: 'watched', label: t('apps.watched') },
              ],
            }),
          ),
        ),
        body,
      )
    }

    function HistoryCard({
      snapshot,
      t,
      language,
      onRangeChange,
      onSelectDate,
    }) {
      const history = snapshot.history
      const maxMs = Math.max(1, ...history.map((day) => day.totalMs))
      const sumMs = history.reduce((sum, day) => sum + day.totalMs, 0)
      const averageMs = history.length > 0 ? sumMs / history.length : 0
      const peak = history.reduce(
        (best, day) => (day.totalMs > best.totalMs ? day : best),
        { date: snapshot.selectedDate, totalMs: 0 },
      )
      const labelIndexes = new Set([0, Math.floor((history.length - 1) / 2), history.length - 1])
      const chartRef = useRef(null)
      const activeBarRef = useRef(null)

      useEffect(() => {
        const chart = chartRef.current
        const activeBar = activeBarRef.current
        if (!chart || !activeBar || snapshot.rangeDays <= 7) return
        const chartRect = chart.getBoundingClientRect()
        const barRect = activeBar.getBoundingClientRect()
        const delta = barRect.left + barRect.width / 2 - (chartRect.left + chartRect.width / 2)
        chart.scrollLeft = Math.max(0, chart.scrollLeft + delta)
      }, [snapshot.rangeDays, snapshot.selectedDate, history.length])

      const bars = history.map((day, index) => {
        const total = Math.max(0, Number(day.totalMs) || 0)
        const active = day.date === snapshot.selectedDate
        const height = total > 0 ? `${Math.max(5, Math.round((total / maxMs) * 100))}%` : '2px'
        const spoken = tf(t, 'history.aria', {
          date: dayLabel(day.date, language, true),
          duration: durationString(total, t, { short: true }),
        })
        const showLabel = history.length <= 7 || labelIndexes.has(index)
        const label =
          history.length <= 7
            ? weekdayShort(day.date, language)
            : showLabel
              ? shortDate(day.date, language)
              : ''
        return h(
          'button',
          {
            key: day.date,
            type: 'button',
            className: `sj-bar-col${active ? ' sj-bar-col--active' : ''}${total <= 0 ? ' sj-bar-col--empty' : ''}`,
            'aria-label': spoken,
            'aria-pressed': active,
            title: spoken,
            ref: active ? activeBarRef : undefined,
            onClick: () => onSelectDate(day.date),
          },
          h(
            'span',
            { className: 'sj-bar-track' },
            h('span', { className: 'sj-bar-fill', style: { height } }),
          ),
          h('span', { className: 'sj-bar-label' }, label),
        )
      })

      return h(
        'section',
        { className: 'sj-card sj-history-card' },
        h(
          'div',
          { className: 'sj-section-head' },
          h(
            'div',
            null,
            h('h2', { className: 'sj-section-title' }, t('history.title')),
            h('p', { className: 'sj-section-sub' }, t('history.subtitle')),
          ),
          h(Segmented, {
            value: snapshot.rangeDays,
            onChange: onRangeChange,
            label: t('history.title'),
            options: [7, 14, 30].map((days) => ({
              value: days,
              label: tf(t, 'history.days', { n: days }),
            })),
          }),
        ),
        h(
          'div',
          { className: 'sj-history-body' },
          h(
            'div',
            {
              className: `sj-history-chart sj-history-chart--${snapshot.rangeDays}`,
              role: 'group',
              'aria-label': t('history.subtitle'),
              ref: chartRef,
            },
            ...bars,
          ),
          h(
            'div',
            { className: 'sj-history-foot' },
            h(
              'div',
              { className: 'sj-history-stats' },
              h(
                'span',
                { className: 'sj-history-stat' },
                `${t('history.avgLabel')} `,
                h('strong', null, durationString(averageMs, t, { short: true })),
              ),
              h(
                'span',
                { className: 'sj-history-stat' },
                `${t('history.peakLabel')} `,
                h('strong', null, durationString(peak.totalMs, t, { short: true })),
              ),
            ),
            h('span', { className: 'sj-history-hint' }, t('history.hint')),
          ),
        ),
      )
    }

    // ---------------------------------------------------------------------
    // Dialogs: app selection and settings
    // ---------------------------------------------------------------------

    function ModalActionError({ error, t, onDismiss }) {
      if (!error) return null
      return h(
        'div',
        { className: 'sj-banner sj-banner--error sj-modal-alert', role: 'alert' },
        h('span', { className: 'sj-banner-icon' }, h(Icon, { name: 'info', size: 17 })),
        h('div', { className: 'sj-banner-text' }, h('div', { className: 'sj-banner-title' }, error)),
        h(
          'button',
          { type: 'button', className: 'sj-btn sj-btn--sm sj-btn--ghost', onClick: onDismiss },
          t('common.dismiss'),
        ),
      )
    }

    function AppsDialog({ open, snapshot, t, busy, actionError, onDismissError, onToggleWatch, onClose }) {
      const titleId = useId()
      const count = snapshot.watchlist.length
      const max = snapshot.limits.maxWatched
      const full = count >= max
      const catalog = snapshot.catalog
      return h(
        Modal,
        { open, onClose, labelledBy: titleId },
        h(
          'div',
          { className: 'sj-modal-head' },
          h(
            'div',
            null,
            h('h2', { className: 'sj-modal-title', id: titleId }, t('dialog.apps.title')),
            h('p', { className: 'sj-modal-sub' }, t('dialog.apps.subtitle')),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'sj-iconbtn',
              'aria-label': t('common.close'),
              title: t('common.close'),
              onClick: onClose,
            },
            h(Icon, { name: 'close', size: 18 }),
          ),
        ),
        h(
          'div',
          { className: 'sj-modal-body' },
          h(ModalActionError, { error: actionError, t, onDismiss: onDismissError }),
          h(
            'div',
            { className: 'sj-pick-list-head' },
            h('span', null, t('dialog.apps.listTitle')),
            h('span', null, tf(t, 'dialog.apps.count', { n: count, max })),
          ),
          full
            ? h('div', { className: 'sj-pick-limit' }, tf(t, 'dialog.apps.maxHint', { max }))
            : null,
          catalog.length === 0
            ? h(
                'div',
                { className: 'sj-pick-empty' },
                h(
                  'span',
                  { className: 'sj-empty-icon' },
                  h(Icon, { name: 'pie', size: 20 }),
                ),
                h('p', { className: 'sj-empty-title' }, t('dialog.apps.listTitle')),
                h('p', { className: 'sj-empty-desc' }, t('dialog.apps.empty')),
              )
            : h(
                'div',
                { className: 'sj-pick-list' },
                ...catalog.map((app) => {
                  const blocked = !app.watched && full
                  const disabled = Boolean(busy) || blocked
                  const buttonTitle = blocked ? tf(t, 'dialog.apps.maxHint', { max }) : undefined
                  return h(
                    'div',
                    { key: app.key, className: 'sj-pick-row' },
                    h(AppGlyph, { app, size: 34 }),
                    h(
                      'div',
                      { className: 'sj-pick-main' },
                      h('div', { className: 'sj-pick-name', title: app.name }, app.name),
                      app.detail
                        ? h('div', { className: 'sj-pick-detail', title: app.detail }, app.detail)
                        : null,
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'sj-pick-btn',
                        'aria-pressed': app.watched === true,
                        'aria-label': tf(t, app.watched ? 'watch.remove' : 'watch.add', {
                          name: app.name,
                        }),
                        title: buttonTitle,
                        disabled,
                        onClick: () => onToggleWatch(app),
                      },
                      h(Icon, { name: app.watched ? 'check' : 'plus', size: 14 }),
                      app.watched ? t('dialog.apps.followed') : t('dialog.apps.follow'),
                    ),
                  )
                }),
              ),
        ),
        h(
          'div',
          { className: 'sj-modal-foot' },
          h(
            'div',
            { className: 'sj-modal-foot-note' },
            h(Icon, { name: 'shield', size: 15 }),
            h('span', null, t('dialog.apps.privacy')),
          ),
          h(
            'button',
            { type: 'button', className: 'sj-btn', onClick: onClose },
            t('dialog.apps.done'),
          ),
        ),
      )
    }

    function SettingsDialog({
      open,
      snapshot,
      t,
      busy,
      actionError,
      onDismissError,
      onClose,
      onSetPaused,
      onSetIdle,
      onExport,
      onClearAll,
    }) {
      const titleId = useId()
      const [clearArmed, setClearArmed] = useState(false)
      const clearButtonRef = useRef(null)
      useEffect(() => {
        if (!open) setClearArmed(false)
      }, [open])
      const recordingOn = snapshot.settings.paused !== true
      const idleSeconds = Math.round(snapshot.settings.idleThresholdMs / 1000)
      const about = tf(t, 'dialog.settings.aboutLine', {
        version: snapshot.version,
        platform: platformLabel(snapshot.status.platform),
        seconds: Math.round(snapshot.status.sampleIntervalMs / 1000),
      })
      return h(
        Modal,
        { open, onClose, labelledBy: titleId, dialogClass: 'sj-modal--settings' },
        h(
          'div',
          { className: 'sj-modal-head' },
          h(
            'div',
            null,
            h('h2', { className: 'sj-modal-title', id: titleId }, t('dialog.settings.title')),
            h('p', { className: 'sj-modal-sub' }, t('dialog.settings.subtitle')),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'sj-iconbtn',
              'aria-label': t('common.close'),
              title: t('common.close'),
              onClick: onClose,
            },
            h(Icon, { name: 'close', size: 18 }),
          ),
        ),
        h(
          'div',
          { className: 'sj-modal-body' },
          h(ModalActionError, { error: actionError, t, onDismiss: onDismissError }),
          h(
            'section',
            { className: 'sj-set-section' },
            h(
              'div',
              { className: 'sj-set-row' },
              h(
                'div',
                { className: 'sj-set-copy' },
                h('p', { className: 'sj-set-label' }, t('dialog.settings.recording')),
                h('p', { className: 'sj-set-desc' }, t('dialog.settings.recordingHint')),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'sj-switch',
                  role: 'switch',
                  'aria-checked': recordingOn,
                  'aria-label': t('dialog.settings.recording'),
                  disabled: Boolean(busy),
                  onClick: () => onSetPaused(recordingOn),
                },
                h('span', { className: 'sj-switch-knob' }),
              ),
            ),
            h(
              'div',
              { className: 'sj-idle-block' },
              h('p', { className: 'sj-set-label' }, t('dialog.settings.idle')),
              h('p', { className: 'sj-set-desc' }, t('dialog.settings.idleHint')),
              h(
                'div',
                { className: 'sj-idle-options', role: 'group', 'aria-label': t('dialog.settings.idle') },
                ...[60, 120, 300, 600].map((seconds) =>
                  h(
                    'button',
                    {
                      key: seconds,
                      type: 'button',
                      className: 'sj-idle-opt',
                      'aria-pressed': idleSeconds === seconds,
                      disabled: Boolean(busy),
                      onClick: () => {
                        if (idleSeconds !== seconds) onSetIdle(seconds)
                      },
                    },
                    tf(t, 'dialog.settings.minute', { n: seconds / 60 }),
                  ),
                ),
              ),
            ),
          ),
          h(
            'section',
            { className: 'sj-set-section' },
            h('h3', { className: 'sj-set-title' }, t('dialog.settings.privacyTitle')),
            h(
              'ul',
              { className: 'sj-privacy-list' },
              h('li', null, t('dialog.settings.privacy1')),
              h('li', null, t('dialog.settings.privacy2')),
              h('li', null, t('dialog.settings.privacy3')),
            ),
          ),
          h(
            'section',
            { className: 'sj-set-section' },
            h('h3', { className: 'sj-set-title' }, t('dialog.settings.dataTitle')),
            h(
              'div',
              { className: 'sj-data-actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'sj-btn sj-btn--sm',
                  disabled: Boolean(busy),
                  onClick: onExport,
                },
                h(Icon, { name: 'download', size: 14 }),
                busy === 'export' ? t('dialog.settings.exporting') : t('dialog.settings.export'),
              ),
              h(
                'button',
                {
                  type: 'button',
                  className: 'sj-btn sj-btn--sm sj-btn--danger-ghost',
                  disabled: Boolean(busy),
                  ref: clearButtonRef,
                  'aria-expanded': clearArmed,
                  onClick: () => setClearArmed(true),
                },
                h(Icon, { name: 'trash', size: 14 }),
                t('dialog.settings.clear'),
              ),
            ),
            clearArmed
              ? h(
                  'div',
                  { className: 'sj-confirm', role: 'alert' },
                  h('p', { className: 'sj-confirm-title' }, t('dialog.settings.clearTitle')),
                  h('p', { className: 'sj-confirm-desc' }, t('dialog.settings.clearDesc')),
                  h(
                    'div',
                    { className: 'sj-confirm-actions' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'sj-btn sj-btn--sm sj-btn--danger',
                        disabled: Boolean(busy),
                        onClick: async () => {
                          const ok = await onClearAll()
                          if (ok) {
                            setClearArmed(false)
                            setTimeout(() => {
                              try {
                                clearButtonRef.current?.focus?.({ preventScroll: true })
                              } catch {
                                clearButtonRef.current?.focus?.()
                              }
                            }, 0)
                          }
                        },
                      },
                      t('dialog.settings.clearConfirm'),
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'sj-btn sj-btn--sm sj-btn--ghost',
                        disabled: Boolean(busy),
                        onClick: () => {
                          setClearArmed(false)
                          setTimeout(() => clearButtonRef.current?.focus?.({ preventScroll: true }), 0)
                        },
                      },
                      t('dialog.settings.cancel'),
                    ),
                  ),
                )
              : null,
          ),
          h(
            'section',
            { className: 'sj-set-section' },
            h('h3', { className: 'sj-set-title' }, t('dialog.settings.about')),
            h('p', { className: 'sj-about' }, about),
          ),
        ),
        h(
          'div',
          { className: 'sj-modal-foot', style: { justifyContent: 'flex-end' } },
          h(
            'button',
            { type: 'button', className: 'sj-btn', onClick: onClose },
            t('dialog.settings.close'),
          ),
        ),
      )
    }

    // ---------------------------------------------------------------------
    // The main panel: one visible page, one rhythm, one status surface.
    // ---------------------------------------------------------------------

    function ShijiPanel({ t, localeService }) {
      const language = useLanguage(localeService)
      const [viewDate, setViewDate] = useState(null)
      const [rangeDays, setRangeDays] = useState(7)
      const [reloadToken, setReloadToken] = useState(0)
      const [snapshot, setSnapshot] = useState(null)
      const [loading, setLoading] = useState(true)
      const [offlineError, setOfflineError] = useState(null)
      const [busy, setBusy] = useState('')
      const [dialog, setDialog] = useState(null)
      const [filter, setFilter] = useState('all')
      const [showAll, setShowAll] = useState(false)
      const [hovered, setHovered] = useState(null)
      const [toast, setToast] = useState(null)
      const [actionError, setActionError] = useState(null)
      const toastSeq = useRef(0)
      const latestSnapshotRef = useRef(null)

      useEffect(() => {
        latestSnapshotRef.current = snapshot
      }, [snapshot])

      useEffect(() => {
        if (!toast) return undefined
        const timer = setTimeout(() => {
          setToast((current) => (current && current.id === toast.id ? null : current))
        }, 3200)
        return () => clearTimeout(timer)
      }, [toast])

      const showToast = useCallback((text, kind = 'info') => {
        toastSeq.current += 1
        setToast({ id: toastSeq.current, text, kind })
      }, [])

      // Fetch a snapshot on date/range changes, then silently refresh every
      // five seconds while the page is visible. A sequence guard makes fast
      // date clicks deterministic; stale responses are simply discarded.
      useEffect(() => {
        let cancelled = false
        let requestSeq = 0
        const run = async (showSpinner) => {
          const mySeq = ++requestSeq
          if (showSpinner) setLoading(true)
          try {
            const result = await requestJson(snapshotUrl(viewDate, rangeDays))
            if (cancelled || mySeq !== requestSeq) return
            latestSnapshotRef.current = result.snapshot
            setSnapshot(result.snapshot)
            setOfflineError(null)
          } catch (error) {
            if (cancelled || mySeq !== requestSeq) return
            setOfflineError(error)
          } finally {
            if (!cancelled && mySeq === requestSeq) setLoading(false)
          }
        }
        run(latestSnapshotRef.current === null)
        const timer = setInterval(() => {
          if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
            run(false)
          }
        }, 5000)
        const onVisibility = () => {
          if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
            run(false)
          }
        }
        if (typeof document !== 'undefined') {
          document.addEventListener('visibilitychange', onVisibility)
        }
        return () => {
          cancelled = true
          clearInterval(timer)
          if (typeof document !== 'undefined') {
            document.removeEventListener('visibilitychange', onVisibility)
          }
        }
      }, [viewDate, rangeDays, reloadToken])

      const act = useCallback(
        async (action, payload, busyId, successMessage) => {
          if (busy) return false
          setBusy(busyId)
          setActionError(null)
          try {
            const result = await requestJson(`${API}/action`, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({
                action,
                ...payload,
                date: viewDate || undefined,
                rangeDays,
              }),
            })
            latestSnapshotRef.current = result.snapshot
            setSnapshot(result.snapshot)
            setOfflineError(null)
            setActionError(null)
            if (successMessage) showToast(successMessage, 'info')
            return true
          } catch (error) {
            const message = localizeError(t, error, latestSnapshotRef.current)
            setActionError(message)
            showToast(message, 'error')
            return false
          } finally {
            setBusy('')
          }
        },
        [busy, viewDate, rangeDays, t, showToast],
      )

      const chooseDate = useCallback((nextDate) => {
        setHovered(null)
        setFilter('all')
        setShowAll(false)
        const today = latestSnapshotRef.current?.today
        setViewDate(nextDate === null || nextDate === today ? null : nextDate)
      }, [])

      const toggleWatch = useCallback(
        async (app) => {
          const watchedNow = Boolean(
            app.watched === true ||
              (latestSnapshotRef.current?.watchlist || []).some((item) => item.key === app.key),
          )
          const message = tf(t, watchedNow ? 'watch.removed' : 'watch.added', { name: app.name })
          return act(
            watchedNow ? 'watch.remove' : 'watch.add',
            { key: app.key },
            `watch:${app.key}`,
            message,
          )
        },
        [act, t],
      )

      const togglePause = useCallback(() => {
        const current = latestSnapshotRef.current
        if (!current) return Promise.resolve(false)
        const nextPaused = current.settings.paused !== true
        return act(
          'paused.set',
          { paused: nextPaused },
          'pause',
          t(nextPaused ? 'toast.paused' : 'toast.resumed'),
        )
      }, [act, t])

      const setPaused = useCallback(
        (nextPaused) => {
          const current = latestSnapshotRef.current
          if (!current || (current.settings.paused === true) === nextPaused) {
            return Promise.resolve(false)
          }
          return act(
            'paused.set',
            { paused: nextPaused },
            'pause',
            t(nextPaused ? 'toast.paused' : 'toast.resumed'),
          )
        },
        [act, t],
      )

      const setIdle = useCallback(
        (seconds) =>
          act('idle.set', { seconds }, `idle:${seconds}`, t('toast.idleSaved')),
        [act, t],
      )

      const clearAll = useCallback(
        () => act('data.clearAll', {}, 'clear-all', t('dialog.settings.cleared')),
        [act, t],
      )

      const restartSampler = useCallback(
        () => act('watcher.restart', {}, 'watcher-restart'),
        [act],
      )

      const reconnect = useCallback(() => {
        setOfflineError(null)
        setReloadToken((value) => value + 1)
      }, [])

      const retryInitial = useCallback(() => {
        setOfflineError(null)
        setLoading(true)
        setReloadToken((value) => value + 1)
      }, [])

      const exportCsv = useCallback(async () => {
        if (busy) return
        setBusy('export')
        setActionError(null)
        try {
          const response = await fetch(`${API}/export.csv`, { cache: 'no-store' })
          if (!response.ok) {
            const error = new Error('network')
            error.code = 'network'
            throw error
          }
          const blob = await response.blob()
          const url = URL.createObjectURL(blob)
          const anchor = document.createElement('a')
          anchor.href = url
          anchor.download = `shiji-usage-${latestSnapshotRef.current?.today || 'records'}.csv`
          anchor.style.display = 'none'
          document.body.appendChild(anchor)
          anchor.click()
          anchor.remove()
          setTimeout(() => URL.revokeObjectURL(url), 2000)
          setActionError(null)
          showToast(t('dialog.settings.exported'), 'info')
        } catch (error) {
          const message = localizeError(t, error, latestSnapshotRef.current)
          setActionError(message)
          showToast(message, 'error')
        } finally {
          setBusy('')
        }
      }, [busy, t, showToast])

      const openApps = useCallback(() => {
        setActionError(null)
        setDialog('apps')
      }, [])
      const openSettings = useCallback(() => {
        setActionError(null)
        setDialog('settings')
      }, [])
      const closeDialog = useCallback(() => {
        setDialog(null)
        setActionError(null)
      }, [])
      const dismissActionError = useCallback(() => setActionError(null), [])

      if (!snapshot) {
        return h(
          React.Fragment,
          null,
          h('style', null, CSS),
          h(
            'div',
            { className: 'sj-page' },
            loading
              ? h(
                  'div',
                  { className: 'sj-statepage' },
                  h('span', { className: 'sj-spinner', 'aria-hidden': 'true' }),
                  h('p', null, t('common.loading')),
                )
              : h(
                  'div',
                  { className: 'sj-statepage' },
                  h(
                    'span',
                    { className: 'sj-state-icon' },
                    h(Icon, { name: 'info', size: 22 }),
                  ),
                  h('h2', null, t('common.loadError')),
                  h('p', null, t('common.loadHint')),
                  h(
                    'button',
                    { type: 'button', className: 'sj-btn sj-btn--primary', onClick: retryInitial },
                    h(Icon, { name: 'refresh', size: 15 }),
                    t('common.retry'),
                  ),
                ),
          ),
        )
      }

      const status = snapshot.status
      const isToday = snapshot.selectedDate === snapshot.today
      const sampleMs = Math.max(1000, status.sampleIntervalMs || 5000)
      const stale =
        status.phase === 'running' &&
        typeof status.lastSampleAt === 'number' &&
        snapshot.generatedAt - status.lastSampleAt > Math.max(15000, sampleMs * 3)
      let effective = 'starting'
      let statusClass = 'starting'
      let statusLabel = t('status.starting')
      if (!status.supported || status.phase === 'unsupported') {
        effective = 'unsupported'
        statusClass = 'unsupported'
        statusLabel = t('status.unsupported')
      } else if (status.phase === 'error') {
        effective = 'error'
        statusClass = 'error'
        statusLabel = t('status.error')
      } else if (snapshot.settings.paused) {
        effective = 'paused'
        statusClass = 'paused'
        statusLabel = t('status.paused')
      } else if (status.idle) {
        effective = 'idle'
        statusClass = 'idle'
        statusLabel = t('status.idle')
      } else if (stale) {
        effective = 'stale'
        statusClass = 'stale'
        statusLabel = t('status.stale')
      } else if (status.phase === 'running') {
        effective = status.current ? 'current' : 'none'
        statusClass = 'recording'
        statusLabel = t('status.recording')
      }
      if (offlineError) {
        effective = 'offline'
        statusClass = 'offline'
        statusLabel = t('status.offline')
      }

      const banners = []
      if (offlineError) {
        banners.push(
          h(
            'div',
            { key: 'offline', className: 'sj-banner sj-banner--warning', role: 'status' },
            h('span', { className: 'sj-banner-icon' }, h(Icon, { name: 'refresh', size: 17 })),
            h(
              'div',
              { className: 'sj-banner-text' },
              h('div', { className: 'sj-banner-title' }, t('banner.offline')),
              h(
                'div',
                { className: 'sj-banner-detail' },
                localizeError(t, offlineError && offlineError.code ? offlineError : { code: 'network' }, snapshot),
              ),
            ),
            h(
              'button',
              { type: 'button', className: 'sj-btn sj-btn--sm', onClick: reconnect },
              t('banner.offlineRetry'),
            ),
          ),
        )
      }
      if (status.warning === 'data_reset' && !offlineError) {
        banners.push(
          h(
            'div',
            { key: 'reset', className: 'sj-banner sj-banner--warning', role: 'status' },
            h('span', { className: 'sj-banner-icon' }, h(Icon, { name: 'info', size: 17 })),
            h('div', { className: 'sj-banner-text' }, h('div', { className: 'sj-banner-title' }, t('banner.dataReset'))),
          ),
        )
      }
      if (status.phase === 'error' && !offlineError) {
        banners.push(
          h(
            'div',
            { key: 'sampler-error', className: 'sj-banner sj-banner--error', role: 'alert' },
            h('span', { className: 'sj-banner-icon' }, h(Icon, { name: 'info', size: 17 })),
            h(
              'div',
              { className: 'sj-banner-text' },
              h('div', { className: 'sj-banner-title' }, t('banner.errorTitle')),
              h('div', { className: 'sj-banner-detail' }, t('banner.errorBody')),
              status.error
                ? h(
                    'details',
                    { className: 'sj-banner-details' },
                    h('summary', null, t('banner.errorDetails')),
                    h('code', null, status.error),
                  )
                : null,
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'sj-btn sj-btn--sm',
                disabled: Boolean(busy),
                onClick: restartSampler,
              },
              h(Icon, { name: 'refresh', size: 13 }),
              t('banner.retry'),
            ),
          ),
        )
      }
      if ((!status.supported || status.phase === 'unsupported') && !offlineError) {
        banners.push(
          h(
            'div',
            { key: 'unsupported', className: 'sj-banner sj-banner--warning', role: 'status' },
            h('span', { className: 'sj-banner-icon' }, h(Icon, { name: 'info', size: 17 })),
            h('div', { className: 'sj-banner-text' }, h('div', { className: 'sj-banner-title' }, t('banner.unsupported'))),
          ),
        )
      }
      if (actionError && !dialog) {
        banners.push(
          h(
            'div',
            { key: 'action-error', className: 'sj-banner sj-banner--error', role: 'alert' },
            h('span', { className: 'sj-banner-icon' }, h(Icon, { name: 'info', size: 17 })),
            h('div', { className: 'sj-banner-text' }, h('div', { className: 'sj-banner-title' }, actionError)),
            h(
              'button',
              {
                type: 'button',
                className: 'sj-btn sj-btn--sm sj-btn--ghost',
                onClick: () => setActionError(null),
              },
              t('common.dismiss'),
            ),
          ),
        )
      }

      const innerContent = h(
        'div',
        {
          className: 'sj-inner',
          inert: dialog ? '' : undefined,
        },
        h(
          'header',
          { className: 'sj-top' },
          h(
            'div',
            { className: 'sj-brand' },
            h('span', { className: 'sj-brandmark' }, h(ShijiMark, { size: 23 })),
            h(
              'div',
              { className: 'sj-brandtext' },
              h('h1', null, t('nav')),
              h('p', { className: 'sj-tagline' }, t('brand.tagline')),
            ),
          ),
          h(
            'div',
            { className: 'sj-top-actions' },
            h(
              'span',
              { className: `sj-status sj-status--${statusClass}`, role: 'status', 'aria-live': 'polite' },
              h('span', { className: 'sj-status-dot', 'aria-hidden': 'true' }),
              h('span', null, statusLabel),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'sj-iconbtn',
                'aria-label': t('header.settings'),
                title: t('header.settings'),
                onClick: openSettings,
              },
              h(Icon, { name: 'settings', size: 18 }),
            ),
          ),
        ),
        h(
          'div',
          { className: 'sj-daterow' },
          h(
            'div',
            { className: 'sj-date-main' },
            h('span', { className: 'sj-date-icon' }, h(Icon, { name: 'calendar', size: 16 })),
            h('span', { className: 'sj-date-label' }, dayLabel(snapshot.selectedDate, language)),
            isToday ? h('span', { className: 'sj-date-tag' }, t('date.todayTag')) : null,
          ),
          h(
            'div',
            { className: 'sj-date-nav' },
            h(
              'button',
              {
                type: 'button',
                className: 'sj-iconbtn',
                'aria-label': t('date.prev'),
                title: t('date.prev'),
                onClick: () => chooseDate(shiftDateKey(snapshot.selectedDate, -1)),
              },
              h(Icon, { name: 'chevronLeft', size: 16 }),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'sj-iconbtn',
                'aria-label': t('date.next'),
                title: t('date.next'),
                disabled: snapshot.selectedDate >= snapshot.today,
                onClick: () => {
                  const next = shiftDateKey(snapshot.selectedDate, 1)
                  if (next <= snapshot.today) chooseDate(next)
                },
              },
              h(Icon, { name: 'chevronRight', size: 16 }),
            ),
            !isToday
              ? h(
                  'button',
                  {
                    type: 'button',
                    className: 'sj-textbtn',
                    onClick: () => chooseDate(null),
                  },
                  t('date.today'),
                )
              : null,
          ),
        ),
        ...banners,
        h(
          'div',
          { className: 'sj-hero' },
          h(HeroCard, { snapshot, t, language, hovered, setHovered }),
          h(NowCard, {
            snapshot,
            t,
            busy,
            effective,
            onTogglePause: togglePause,
            onToggleWatch: toggleWatch,
            onRetry: restartSampler,
            onReconnect: reconnect,
          }),
        ),
        h(WatchSection, {
          snapshot,
          t,
          language,
          busy,
          onOpenApps: openApps,
          onToggleWatch: toggleWatch,
        }),
        h(
          'div',
          { className: 'sj-columns' },
          h(AppsCard, {
            snapshot,
            t,
            language,
            filter,
            setFilter,
            showAll,
            setShowAll,
            busy,
            onToggleWatch: toggleWatch,
            onBackToday: () => chooseDate(null),
          }),
          h(HistoryCard, {
            snapshot,
            t,
            language,
            onRangeChange: setRangeDays,
            onSelectDate: chooseDate,
          }),
        ),
        h(
          'footer',
          { className: 'sj-footer' },
          h(
            'span',
            { className: 'sj-footer-item' },
            h(Icon, { name: 'shield', size: 13 }),
            h('span', null, t('footer.privacy')),
          ),
          h(
            'span',
            { className: 'sj-footer-item' },
            h('span', { className: 'sj-meta-dot', 'aria-hidden': 'true' }),
            h('span', null, t('footer.local')),
          ),
        ),
      )

      const content = h('div', { className: 'sj-container' }, innerContent)

      return h(
        React.Fragment,
        null,
        h('style', null, CSS),
        h(
          'div',
          { className: `sj-page${dialog ? ' sj-page--modal-open' : ''}` },
          content,
          h(AppsDialog, {
            open: dialog === 'apps',
            snapshot,
            t,
            busy,
            actionError,
            onDismissError: dismissActionError,
            onToggleWatch: toggleWatch,
            onClose: closeDialog,
          }),
          h(SettingsDialog, {
            open: dialog === 'settings',
            snapshot,
            t,
            busy,
            actionError,
            onDismissError: dismissActionError,
            onClose: closeDialog,
            onSetPaused: setPaused,
            onSetIdle: setIdle,
            onExport: exportCsv,
            onClearAll: clearAll,
          }),
          h(Toast, { toast }),
        ),
      )
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'shiji: dictionary')
      const t = ctx.locale.bind(NS)
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          {
            name: 'sidebar.panellist',
            id: 'shiji',
            order: 28,
            label: () => t('nav'),
            locale: NS,
          },
          SidebarIcon,
        ),
      )
      ctx.slots.inject('main', () =>
        ctx.slots.register(
          {
            name: 'main',
            key: 'shiji',
            locale: NS,
            inject: () => ({
              t,
              localeService: ctx.locale,
            }),
          },
          ShijiPanel,
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply,
    }
  },
})
