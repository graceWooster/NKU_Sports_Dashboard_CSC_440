import { useEffect, useMemo, useState } from 'react'
import './App.css'
import {
  getAdminSession,
  getPlayers,
  getSchedule,
  getTeamStats,
  getWorkbookStatus,
  loginAdmin,
  logoutAdmin,
  scrapeAllSchools,
  scrapeSchedules,
} from './api'

const PLAYER_STATS = [
  { key: 'games_played', label: 'Games' },
  { key: 'minutes', label: 'Minutes' },
  { key: 'field_goal_percentage', label: 'FG%' },
  { key: 'three_point_percentage', label: '3PT%' },
  { key: 'free_throw_percentage', label: 'FT%' },
  { key: 'offensive_rebounds', label: 'Off. rebounds' },
  { key: 'defensive_rebounds', label: 'Def. rebounds' },
  { key: 'rebounds', label: 'Rebounds' },
  { key: 'assists', label: 'Assists' },
  { key: 'steals', label: 'Steals' },
  { key: 'blocks', label: 'Blocks' },
  { key: 'points', label: 'Points' },
]

const TEAM_STATS = [
  { key: 'points_per_game', label: 'Points per game' },
  { key: 'rebounds_per_game', label: 'Rebounds per game' },
  { key: 'assists_per_game', label: 'Assists per game' },
  { key: 'field_goal_percentage', label: 'Field goal percentage' },
  { key: 'three_point_percentage', label: 'Three-point percentage' },
  { key: 'free_throw_percentage', label: 'Free-throw percentage' },
]

const EMPTY_PLAYERS = []

const LEADERS = [
  { key: 'points', label: 'Scoring leader', unit: 'PTS' },
  { key: 'rebounds', label: 'Rebounding leader', unit: 'REB' },
  { key: 'assists', label: 'Assist leader', unit: 'AST' },
]


const SCHOOLS = [
  { id: 'detroit', name: 'Detroit Mercy', dataAvailable: true, logo: '/logos/detroit.png' },
  { id: 'nku', name: 'Northern Kentucky', dataAvailable: true, logo: '/logos/nku.png' },
  { id: 'gbp', name: 'Green Bay', dataAvailable: true, logo: '/logos/green-bay.png' },
  { id: 'csu', name: 'Cleveland State', dataAvailable: true, logo: '/logos/cleveland-state.png' },
  { id: 'iui', name: 'IU Indianapolis', dataAvailable: true, logo: '/logos/iu-indianapolis.png' },
  { id: 'mke', name: 'Milwaukee', dataAvailable: true, logo: '/logos/milwaukee.png' },
  { id: 'niu', name: 'Northern Illinois', dataAvailable: true, logo: '/logos/northern-illinois.png' },
  { id: 'oakland', name: 'Oakland', dataAvailable: true, logo: '/logos/oakland.png' },
  { id: 'rmu', name: 'Robert Morris', dataAvailable: true, logo: '/logos/robert-morris.png' },
  { id: 'wsu', name: 'Wright State', dataAvailable: true, logo: '/logos/wright-state.png' },
  { id: 'pfu', name: 'Purdue Fort Wayne', dataAvailable: true, logo: '/logos/purdue-fort-wayne.png' },
  { id: 'ysu', name: 'Youngstown State', dataAvailable: true, logo: '/logos/youngstown-state.png' },
]


function formatStat(value, key) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

  const numericValue = Number(value)
  if (!Number.isFinite(numericValue)) {
    return '—'
  }

  if (key.endsWith('_percentage')) {
    return `${(numericValue * 100).toFixed(1)}%`
  }

  return Number.isInteger(numericValue)
    ? String(numericValue)
    : numericValue.toFixed(1)
}

function StatSelector({ title, stats, selectedStats, onChange }) {
  const toggleStat = (key) => {
    onChange((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key],
    )
  }

  return (
    <section
      className="stat-visibility-panel"
      style={{
        margin: '1rem 0',
        padding: '1rem',
        border: '1px solid #d8dee8',
        borderRadius: '10px',
        background: '#ffffff',
      }}
    >
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      <div
        className="stat-checkboxes"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.65rem 1rem',
        }}
      >
        {stats.map(({ key, label }) => (
          <label
            key={key}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <input
              type="checkbox"
              checked={selectedStats.includes(key)}
              onChange={() => toggleStat(key)}
            />
            {label}
          </label>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
        <button type="button" onClick={() => onChange(stats.map((stat) => stat.key))}>
          Select All
        </button>
        <button type="button" onClick={() => onChange([])}>
          Clear All
        </button>
      </div>
      <p className="data-note" style={{ marginBottom: 0 }}>
        {selectedStats.length} of {stats.length} statistics selected.
      </p>
    </section>
  )
}

function LoadingMessage({ message }) {
  return (
    <div className="empty-state" role="status" aria-live="polite">
      <p>{message}</p>
    </div>
  )
}

function ErrorMessage({ message, onRetry }) {
  return (
    <div className="empty-state" role="alert">
      <h3>Something went wrong</h3>
      <p>{message}</p>
      <button type="button" onClick={onRetry}>Try Again</button>
    </div>
  )
}

function EmptyMessage({ title, message }) {
  return (
    <div className="empty-state" role="status">
      <h3>{title}</h3>
      <p>{message}</p>
    </div>
  )
}

const COMPARISON_STATS = [
  { key: 'points_per_game', label: 'Points per Game', unit: 'PPG' },
  { key: 'rebounds_per_game', label: 'Rebounds per Game', unit: 'RPG' },
  { key: 'assists_per_game', label: 'Assists per Game', unit: 'APG' },
]

const SCHEDULE_FILTERS = [
  { id: 'all', label: 'All games' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Results' },
]

const SCHOOL_ALIASES = {
  detroit: ['detroit mercy', 'detroit'],
  nku: ['northern kentucky', 'nku'],
  gbp: ['green bay'],
  csu: ['cleveland state', 'cleveland st'],
  iui: ['iu indianapolis', 'iupui', 'indianapolis'],
  mke: ['milwaukee'],
  niu: ['northern illinois'],
  oakland: ['oakland'],
  rmu: ['robert morris'],
  wsu: ['wright state'],
  pfu: ['purdue fort wayne', 'fort wayne'],
  ysu: ['youngstown state'],
}

function escapeCsv(value) {
  const text = String(value ?? '')
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

function TeamComparisonChart({ title, statKey, unit, teams, selectedSchoolId }) {
  const values = teams
    .filter((team) => Number.isFinite(Number(team.stats?.[statKey])))
    .sort((a, b) => Number(b.stats[statKey]) - Number(a.stats[statKey]))
  const maxValue = Math.max(...values.map((team) => Number(team.stats[statKey])), 1)

  return (
    <section className="comparison-section" aria-label={title}>
      <div className="page-heading">
        <h3>{title}</h3>
        <p>Compare season averages across the available Horizon League teams.</p>
      </div>
      {values.length === 0 ? (
        <p className="data-note">No comparison data is available for this statistic.</p>
      ) : (
        <div className="team-chart">
          {values.map((team) => {
            const value = Number(team.stats[statKey])
            return (
              <div
                className="team-chart-row"
                key={team.id}
              >
                <div className="team-chart-label">
                  <img
                    src={team.logo}
                    alt=""
                    className="team-logo team-chart-logo"
                    onError={(event) => { event.currentTarget.style.visibility = 'hidden' }}
                  />
                  <span className={`team-chart-name ${team.id === selectedSchoolId ? 'selected' : ''}`}>
                    {team.name}{team.id === selectedSchoolId ? ' (Selected)' : ''}
                  </span>
                </div>
                <div
                  className="team-chart-track"
                  role="img"
                  aria-label={`${team.name}: ${value.toFixed(1)} ${unit}`}
                >
                  <div
                    className={`team-chart-bar ${team.id === selectedSchoolId ? 'selected' : ''}`}
                    style={{ width: `${(value / maxValue) * 100}%` }}
                  />
                </div>
                <strong className="team-chart-value">{value.toFixed(1)}</strong>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

function App() {
  const [selectedPlayer, setSelectedPlayer] = useState(null)
  const [selectedSchoolId, setSelectedSchoolId] = useState('nku')
  const [currentPage, setCurrentPage] = useState('dashboard')
  const [theme, setTheme] = useState(() => localStorage.getItem('dashboard-theme') || 'light')
  const [favoriteSchools, setFavoriteSchools] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('favorite-schools') || '[]')
    } catch {
      return []
    }
  })
  const [favoritePlayers, setFavoritePlayers] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('favorite-players') || '[]')
    } catch {
      return []
    }
  })
  const [playerData, setPlayerData] = useState({
    schoolId: 'nku',
    players: [],
    error: '',
    loading: true,
  })
  const [teamData, setTeamData] = useState({
    schoolId: 'nku',
    stats: null,
    error: '',
    loading: true,
  })
  const [playerSearch, setPlayerSearch] = useState('')
  const [minimumGames, setMinimumGames] = useState('0')
  const [sortKey, setSortKey] = useState('points')
  const [sortDirection, setSortDirection] = useState('desc')
  const [comparisonNumbers, setComparisonNumbers] = useState(['', ''])
  const [visiblePlayerStats, setVisiblePlayerStats] = useState(
    PLAYER_STATS.map((stat) => stat.key),
  )
  const [visibleTeamStats, setVisibleTeamStats] = useState(
    TEAM_STATS.map((stat) => stat.key),
  )
  const [retryCount, setRetryCount] = useState(0)
  const [allTeamStats, setAllTeamStats] = useState([])
  const [allTeamStatsLoading, setAllTeamStatsLoading] = useState(true)
  const [allTeamStatsError, setAllTeamStatsError] = useState('')
  const [adminPanelOpen, setAdminPanelOpen] = useState(false)
  const [adminSession, setAdminSession] = useState({
    loading: true,
    username: '',
    csrfToken: '',
    error: '',
  })
  const [adminUsername, setAdminUsername] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [adminBusy, setAdminBusy] = useState(false)
  const [adminMessage, setAdminMessage] = useState('')
  const [scrapeResults, setScrapeResults] = useState(null)
  const [scheduleScrapeResults, setScheduleScrapeResults] = useState(null)
  const [scheduleFilter, setScheduleFilter] = useState('all')
  const [scheduleData, setScheduleData] = useState({
    schoolId: '',
    season: '',
    sourceUrl: '',
    updatedAt: '',
    games: [],
    loading: true,
    error: '',
  })
  const [workbookStatus, setWorkbookStatus] = useState({
    schoolId: '',
    lastUpdated: '',
    error: '',
  })
  const [standingsData, setStandingsData] = useState({
    loading: true,
    error: '',
    rows: [],
  })

  useEffect(() => {
    getAdminSession()
      .then((session) => {
        setAdminSession({
          loading: false,
          username: session.authenticated ? session.username : '',
          csrfToken: session.csrfToken,
          error: '',
        })
      })
      .catch((error) => {
        setAdminSession((current) => ({
          ...current,
          loading: false,
          error: error.message,
        }))
      })
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('dashboard-theme', theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem('favorite-schools', JSON.stringify(favoriteSchools))
  }, [favoriteSchools])

  useEffect(() => {
    localStorage.setItem('favorite-players', JSON.stringify(favoritePlayers))
  }, [favoritePlayers])

  const handleRetry = () => {
    setPlayerData((current) => ({
      ...current,
      schoolId: selectedSchoolId,
      error: '',
      loading: true,
    }))
    setTeamData((current) => ({
      ...current,
      schoolId: selectedSchoolId,
      error: '',
      loading: true,
    }))
    setRetryCount((count) => count + 1)
  }

  const selectedSchool = SCHOOLS.find(
    (school) => school.id === selectedSchoolId,
  )
  const players = playerData.schoolId === selectedSchoolId
    ? playerData.players
    : EMPTY_PLAYERS
  const apiError = playerData.schoolId === selectedSchoolId
    ? playerData.error
    : ''
  const isLoading = selectedSchool.dataAvailable &&
    (playerData.schoolId !== selectedSchoolId || playerData.loading)
  const teamStats = teamData.schoolId === selectedSchoolId
    ? teamData.stats
    : null
  const teamStatsError = teamData.schoolId === selectedSchoolId
    ? teamData.error
    : ''
  const isTeamStatsLoading = selectedSchool.dataAvailable &&
    (teamData.schoolId !== selectedSchoolId || teamData.loading)

  useEffect(() => {
    const controller = new AbortController()

    if (!selectedSchool.dataAvailable) {
      return () => controller.abort()
    }

    getWorkbookStatus(selectedSchoolId, { signal: controller.signal })
      .then(({ last_updated: lastUpdated }) => {
        if (!controller.signal.aborted) {
          setWorkbookStatus({ schoolId: selectedSchoolId, lastUpdated, error: '' })
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error('Workbook update time error:', error)
          setWorkbookStatus({ schoolId: selectedSchoolId, lastUpdated: '', error: error.message })
        }
      })

    return () => controller.abort()
  }, [selectedSchool.dataAvailable, selectedSchoolId, retryCount])
  useEffect(() => {
    const controller = new AbortController()
    setAllTeamStatsLoading(true)
    setAllTeamStatsError('')

    Promise.all(
      SCHOOLS.filter((school) => school.dataAvailable).map(async (school) => {
        const stats = await getTeamStats(school.id, { signal: controller.signal })
        return { ...school, stats }
      }),
    )
      .then((results) => {
        if (!controller.signal.aborted) {
          setAllTeamStats(results)
          setAllTeamStatsLoading(false)
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error('Team comparison data error:', error)
          setAllTeamStatsError('Unable to load the school comparison chart data.')
          setAllTeamStatsLoading(false)
        }
      })

    return () => controller.abort()
  }, [retryCount])

  useEffect(() => {
    const controller = new AbortController()
    setStandingsData((current) => ({ ...current, loading: true, error: '' }))

    Promise.all(
      SCHOOLS.map(async (school) => {
        try {
          return { school, schedule: await getSchedule(school.id, { signal: controller.signal }) }
        } catch {
          return { school, schedule: null }
        }
      }),
    )
      .then((results) => {
        if (controller.signal.aborted) return

        const rows = results.map(({ school, schedule }) => {
          let wins = 0
          let losses = 0

          for (const game of schedule?.games || []) {
            if (game.status !== 'completed') continue

            const opponent = String(game.opponent || '').toLowerCase()
            const isLeagueGame = SCHOOLS.some((leagueSchool) =>
              leagueSchool.id !== school.id &&
              SCHOOL_ALIASES[leagueSchool.id].some((alias) => opponent.includes(alias)),
            )

            if (!isLeagueGame) continue
            if (/^w\b/i.test(String(game.result || '').trim())) wins += 1
            if (/^l\b/i.test(String(game.result || '').trim())) losses += 1
          }

          const games = wins + losses
          return {
            ...school,
            wins,
            losses,
            percentage: games ? wins / games : 0,
          }
        }).sort((a, b) =>
          b.percentage - a.percentage ||
          b.wins - a.wins ||
          a.name.localeCompare(b.name),
        )

        setStandingsData({ loading: false, error: '', rows })
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setStandingsData({ loading: false, error: error.message, rows: [] })
        }
      })

    return () => controller.abort()
  }, [])

  const filteredPlayers = useMemo(() => {
    const query = playerSearch.trim().toLocaleLowerCase()
    return players
      .filter((player) => {
        const matchesSearch =
          !query ||
          String(player.name ?? '').toLocaleLowerCase().includes(query) ||
          String(player.number ?? '').includes(query)
        const matchesGames =
          Number(player.games_played ?? 0) >= Number(minimumGames)
        return matchesSearch && matchesGames
      })
      .sort((a, b) => {
        const aValue = a[sortKey]
        const bValue = b[sortKey]
        const comparison =
          sortKey === 'name'
            ? String(aValue ?? '').localeCompare(String(bValue ?? ''))
            : Number(aValue ?? 0) - Number(bValue ?? 0)
        return sortDirection === 'asc' ? comparison : -comparison
      })
  }, [players, playerSearch, minimumGames, sortKey, sortDirection])

  const comparisonPlayers = comparisonNumbers.map(
    (number) => players.find((player) => String(player.number) === number) ?? null,
  )

  useEffect(() => {
    const controller = new AbortController()

    if (!selectedSchool.dataAvailable) {
      return () => controller.abort()
    }

    getPlayers(selectedSchoolId, { signal: controller.signal })
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error('Unexpected data format from the server')
        }

        setPlayerData({
          schoolId: selectedSchoolId,
          players: data,
          error: '',
          loading: false,
        })
      })
      .catch((error) => {
        if (controller.signal.aborted) {
          return
        }
        console.error('API error:', error)
        setPlayerData({
          schoolId: selectedSchoolId,
          players: [],
          error: error.message,
          loading: false,
        })
      })

    getTeamStats(selectedSchoolId, { signal: controller.signal })
      .then((data) => {
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          throw new Error('Unexpected team statistics format from the server')
        }

        setTeamData({
          schoolId: selectedSchoolId,
          stats: data,
          error: '',
          loading: false,
        })
      })
      .catch((error) => {
        if (controller.signal.aborted) {
          return
        }
        console.error('Team statistics API error:', error)
        setTeamData({
          schoolId: selectedSchoolId,
          stats: null,
          error: error.message,
          loading: false,
        })
      })

    return () => controller.abort()
  }, [selectedSchool.dataAvailable, selectedSchoolId, retryCount])

  useEffect(() => {
    const controller = new AbortController()

    if (!selectedSchool.dataAvailable) {
      return () => controller.abort()
    }

    getSchedule(selectedSchoolId, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setScheduleData({
            schoolId: selectedSchoolId,
            season: data.season,
            sourceUrl: data.source_url,
            updatedAt: data.updated_at,
            games: data.games,
            loading: false,
            error: '',
          })
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setScheduleData({
            schoolId: selectedSchoolId,
            season: '',
            sourceUrl: '',
            updatedAt: '',
            games: [],
            loading: false,
            error: error.message,
          })
        }
      })

    return () => controller.abort()
  }, [selectedSchool.dataAvailable, selectedSchoolId, retryCount])

  const handlePageChange = (page) => {
    setCurrentPage(page)
    setSelectedPlayer(null)
  }

  const toggleFavoriteSchool = () => {
    setFavoriteSchools((current) =>
      current.includes(selectedSchoolId)
        ? current.filter((id) => id !== selectedSchoolId)
        : [...current, selectedSchoolId],
    )
  }

  const toggleFavoritePlayer = () => {
    if (!selectedPlayer) return
    const key = `${selectedSchoolId}:${selectedPlayer.number ?? selectedPlayer.name}`
    setFavoritePlayers((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key],
    )
  }

  const exportFilteredPlayers = () => {
    const visibleStats = PLAYER_STATS.filter(({ key }) => visiblePlayerStats.includes(key))
    const header = ['Jersey', 'Player', ...visibleStats.map(({ label }) => label)]
    const rows = filteredPlayers.map((player) => [
      player.number ?? '',
      player.name ?? '',
      ...visibleStats.map(({ key }) => formatStat(player[key], key)),
    ])
    const csv = [header, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${selectedSchoolId}-player-stats.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  const handleAdminLogin = async (event) => {
    event.preventDefault()
    setAdminBusy(true)
    setAdminMessage('')

    try {
      const session = await loginAdmin(
        adminUsername,
        adminPassword,
        adminSession.csrfToken,
      )
      setAdminSession({
        loading: false,
        username: session.username,
        csrfToken: session.csrfToken,
        error: '',
      })
      setAdminPassword('')
      setAdminMessage(`Signed in as ${session.username}.`)
    } catch (error) {
      setAdminMessage(error.message)
    } finally {
      setAdminBusy(false)
    }
  }

  const handleAdminLogout = async () => {
    setAdminBusy(true)
    setAdminMessage('')

    try {
      const session = await logoutAdmin(adminSession.csrfToken)
      setAdminSession((current) => ({
        ...current,
        username: '',
        csrfToken: session.csrfToken,
      }))
      setScrapeResults(null)
      setAdminMessage('Signed out.')
    } catch (error) {
      setAdminMessage(error.message)
    } finally {
      setAdminBusy(false)
    }
  }

  const handleScrapeAll = async () => {
    setAdminBusy(true)
    setAdminMessage('Scraping statistics for all 12 schools. This may take a few minutes.')
    setScrapeResults(null)

    try {
      const results = await scrapeAllSchools(adminSession.csrfToken)
      setScrapeResults(results)
      setAdminMessage(
        `Scrape finished: ${results.updated.length} updated, ${results.failed.length} failed.`,
      )

      if (results.updated.length > 0) {
        handleRetry()
      }
    } catch (error) {
      setAdminMessage(error.message)
    } finally {
      setAdminBusy(false)
    }
  }

  const handleScrapeSchedules = async () => {
    setAdminBusy(true)
    setAdminMessage('Refreshing schedules and results for all 12 schools…')
    setScheduleScrapeResults(null)

    try {
      const results = await scrapeSchedules(adminSession.csrfToken)
      setScheduleScrapeResults(results)
      setAdminMessage(
        `Schedule refresh finished: ${results.updated.length} updated, ${results.failed.length} failed.`,
      )
      if (results.updated.includes(selectedSchoolId)) {
        setRetryCount((count) => count + 1)
      }
    } catch (error) {
      setAdminMessage(error.message)
    } finally {
      setAdminBusy(false)
    }
  }

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDirection((direction) => direction === 'asc' ? 'desc' : 'asc')
    } else {
      setSortKey(key)
      setSortDirection(key === 'name' ? 'asc' : 'desc')
    }
  }

  const renderPlayerList = () => {
    if (isLoading) {
      return <p className="sidebar-description">Loading players...</p>
    }

    if (apiError) {
      return (
        <div className="sidebar-description" role="alert">
          <p>Unable to load the player roster.</p>
          <button type="button" onClick={handleRetry}>Try Again</button>
        </div>
      )
    }

    if (players.length === 0) {
      return <p className="sidebar-description">No player data is available for this school yet.</p>
    }

    return players.map((player, index) => (
      <button
        key={player.number ?? player.id ?? index}
        className={`player-button ${
          selectedPlayer === player ? 'selected' : ''
        }`}
        onClick={() => setSelectedPlayer(player)}
      >
        <span className="player-number">{player.number ?? '—'}</span>
        <span className="player-info">
          <strong>{player.name ?? 'Name unavailable'}</strong>
          <small>{player.games_played ?? '—'} games played</small>
        </span>
      </button>
    ))
  }

  const renderPlayerDetails = () => {
    if (isLoading) {
      return <LoadingMessage message={`Loading ${selectedSchool.name} player data...`} />
    }

    if (apiError) {
      return (
        <ErrorMessage
          message="We couldn't retrieve the player roster. Check that the Django backend is running, then try again."
          onRetry={handleRetry}
        />
      )
    }

    if (players.length === 0) {
      return (
        <EmptyMessage
          title="No player data available"
          message={`There are currently no player records to display for ${selectedSchool.name}.`}
        />
      )
    }

    const leadingScorer = players.reduce(
      (leader, player) => (
        !leader || Number(player.points ?? 0) > Number(leader.points ?? 0)
          ? player
          : leader
      ),
      null,
    )
    const snapshotStats = [
      { label: 'Points per game', value: formatStat(teamStats?.points_per_game, 'points_per_game') },
      { label: 'Rebounds per game', value: formatStat(teamStats?.rebounds_per_game, 'rebounds_per_game') },
      { label: 'Assists per game', value: formatStat(teamStats?.assists_per_game, 'assists_per_game') },
      {
        label: 'Scoring leader',
        value: leadingScorer
          ? `${leadingScorer.name} · ${formatStat(leadingScorer.points, 'points')} PTS`
          : '—',
      },
    ]

    if (!selectedPlayer) {
      return (
        <>
          <section className="season-snapshot" aria-label={`${selectedSchool.name} season snapshot`}>
            <div className="season-snapshot-heading">
              <div>
                <h2>Season snapshot</h2>
                <p>{selectedSchool.name} men's basketball</p>
              </div>
              <span className="snapshot-season-label">Current season</span>
            </div>
            <div className="snapshot-grid">
              {snapshotStats.map(({ label, value }) => (
                <article className="snapshot-card" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </article>
              ))}
            </div>
          </section>
        </>
      )
    }

    return (
      <>
        <section className="season-snapshot compact" aria-label={`${selectedSchool.name} season snapshot`}>
          <div className="season-snapshot-heading">
            <div>
              <h2>Season snapshot</h2>
              <p>{selectedSchool.name} men's basketball</p>
            </div>
          </div>
          <div className="snapshot-grid">
            {snapshotStats.map(({ label, value }) => (
              <article className="snapshot-card" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </article>
            ))}
          </div>
        </section>
        <div className="player-header">
          <div className="player-avatar">
            {String(selectedPlayer.number ?? '').replace('#', '')}
          </div>
          <div>
            <h2>{selectedPlayer.name ?? 'Player details'}</h2>
            <p>{selectedPlayer.number ?? '—'} · {selectedPlayer.games_played ?? '—'} games</p>
          </div>
          <button
            type="button"
            className="favorite-player-button"
            aria-label={favoritePlayers.includes(`${selectedSchoolId}:${selectedPlayer.number ?? selectedPlayer.name}`) ? 'Remove player from favorites' : 'Add player to favorites'}
            aria-pressed={favoritePlayers.includes(`${selectedSchoolId}:${selectedPlayer.number ?? selectedPlayer.name}`)}
            onClick={toggleFavoritePlayer}
          >
            {favoritePlayers.includes(`${selectedSchoolId}:${selectedPlayer.number ?? selectedPlayer.name}`) ? '★' : '☆'}
          </button>
        </div>

        <h3>Season Statistics</h3>
        <div className="stats-grid player-stat-grid">
          {PLAYER_STATS.filter(({ key }) => visiblePlayerStats.includes(key)).map(({ key, label }) => (
            <div className="stat-card" key={key}>
              <span>{label}</span>
              <strong>{formatStat(selectedPlayer[key], key)}</strong>
            </div>
          ))}
        </div>
        <p className="data-note">Per-game averages and shooting percentages from the season workbook.</p>
      </>
    )
  }

  const renderPlayersPage = () => {
    if (isLoading) {
      return <LoadingMessage message={`Loading ${selectedSchool.name} players...`} />
    }

    if (apiError) {
      return (
        <ErrorMessage
          message="We couldn't retrieve the player list. Check that the Django backend is running, then try again."
          onRetry={handleRetry}
        />
      )
    }

    if (players.length === 0) {
      return (
        <EmptyMessage
          title="No players found"
          message={`No player records are currently available for ${selectedSchool.name}.`}
        />
      )
    }

    return (
      <>
        <div className="player-controls">
          <label>
            Search players
            <input
              type="search"
              placeholder="Name or jersey number"
              value={playerSearch}
              onChange={(event) => setPlayerSearch(event.target.value)}
            />
          </label>
          <label>
            Minimum games played
            <select
              value={minimumGames}
              onChange={(event) => setMinimumGames(event.target.value)}
            >
              <option value="0">All players</option>
              <option value="10">10+ games</option>
              <option value="20">20+ games</option>
              <option value="30">30+ games</option>
            </select>
          </label>
        </div>

        <StatSelector
          title="Customize Player Statistics"
          stats={PLAYER_STATS}
          selectedStats={visiblePlayerStats}
          onChange={setVisiblePlayerStats}
        />
        <div className="table-actions">
          <button type="button" onClick={exportFilteredPlayers} disabled={filteredPlayers.length === 0}>
            Export filtered players to CSV
          </button>
        </div>

        <div
          className="table-scroll"
          tabIndex={0}
          aria-label="Player statistics table. Scroll horizontally to view all columns."
        >
          <table className="player-stats-table roster-table">
            <thead>
              <tr>
                <th scope="col"
                    aria-sort={sortKey === 'number' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button className="sort-button" onClick={() => handleSort('number')}>
                    #
                    <svg className="sort-button-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       strokeWidth="2">
                      <path d="M7 5C7.55228 5 8 5.44772 8 6V15.5858L10.2929 13.2929C10.6834 12.9024 11.3166 12.9024
                          11.7071 13.2929C12.0976 13.6834 12.0976 14.3166 11.7071 14.7071L7.70711 18.7071C7.31658 19.0976
                          6.68342 19.0976 6.29289 18.7071L2.29289 14.7071C1.90237 14.3166 1.90237 13.6834 2.29289
                          13.2929C2.68342 12.9024 3.31658 12.9024 3.70711 13.2929L6 15.5858V6C6 5.44772 6.44772 5 7
                          5ZM16.2929 5.29289C16.6834 4.90237 17.3166 4.90237 17.7071 5.29289L21.7071 9.29289C22.0976 9.68342
                          22.0976 10.3166 21.7071 10.7071C21.3166 11.0976 20.6834 11.0976 20.2929 10.7071L18 8.41421V18C18
                          18.5523 17.5523 19 17 19C16.4477 19 16 18.5523 16 18V8.41421L13.7071 10.7071C13.3166 11.0976 12.6834
                          11.0976 12.2929 10.7071C11.9024 10.3166 11.9024 9.68342 12.2929 9.29289L16.2929 5.29289Z"
                          fill="#0F1729"/>
                    </svg>
                  </button>
                </th>
                <th scope="col" aria-sort={sortKey === 'name' ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}>
                  <button className="sort-button" onClick={() => handleSort('name')}>
                    Player
                    <svg className="sort-button-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       strokeWidth="2">
                      <path d="M7 5C7.55228 5 8 5.44772 8 6V15.5858L10.2929 13.2929C10.6834 12.9024 11.3166 12.9024
                          11.7071 13.2929C12.0976 13.6834 12.0976 14.3166 11.7071 14.7071L7.70711 18.7071C7.31658 19.0976
                          6.68342 19.0976 6.29289 18.7071L2.29289 14.7071C1.90237 14.3166 1.90237 13.6834 2.29289
                          13.2929C2.68342 12.9024 3.31658 12.9024 3.70711 13.2929L6 15.5858V6C6 5.44772 6.44772 5 7
                          5ZM16.2929 5.29289C16.6834 4.90237 17.3166 4.90237 17.7071 5.29289L21.7071 9.29289C22.0976 9.68342
                          22.0976 10.3166 21.7071 10.7071C21.3166 11.0976 20.6834 11.0976 20.2929 10.7071L18 8.41421V18C18
                          18.5523 17.5523 19 17 19C16.4477 19 16 18.5523 16 18V8.41421L13.7071 10.7071C13.3166 11.0976 12.6834
                          11.0976 12.2929 10.7071C11.9024 10.3166 11.9024 9.68342 12.2929 9.29289L16.2929 5.29289Z"
                          fill="#0F1729"/>
                    </svg>
                  </button>
                </th>
                {PLAYER_STATS.filter(({ key }) => visiblePlayerStats.includes(key)).map(({ key, label }) => (
                  <th
                    scope="col"
                    key={key}
                    aria-sort={sortKey === key ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <button className="sort-button" onClick={() => handleSort(key)}>
                      {label}
                      <svg className="sort-button-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       strokeWidth="2">
                        <path d="M7 5C7.55228 5 8 5.44772 8 6V15.5858L10.2929 13.2929C10.6834 12.9024 11.3166 12.9024
                          11.7071 13.2929C12.0976 13.6834 12.0976 14.3166 11.7071 14.7071L7.70711 18.7071C7.31658 19.0976
                          6.68342 19.0976 6.29289 18.7071L2.29289 14.7071C1.90237 14.3166 1.90237 13.6834 2.29289
                          13.2929C2.68342 12.9024 3.31658 12.9024 3.70711 13.2929L6 15.5858V6C6 5.44772 6.44772 5 7
                          5ZM16.2929 5.29289C16.6834 4.90237 17.3166 4.90237 17.7071 5.29289L21.7071 9.29289C22.0976 9.68342
                          22.0976 10.3166 21.7071 10.7071C21.3166 11.0976 20.6834 11.0976 20.2929 10.7071L18 8.41421V18C18
                          18.5523 17.5523 19 17 19C16.4477 19 16 18.5523 16 18V8.41421L13.7071 10.7071C13.3166 11.0976 12.6834
                          11.0976 12.2929 10.7071C11.9024 10.3166 11.9024 9.68342 12.2929 9.29289L16.2929 5.29289Z"
                          fill="#0F1729"/>
                      </svg>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredPlayers.map((player, index) => (
                <tr
                  key={player.number ?? player.id ?? index}
                >
                  <td>{player.number ?? '—'}</td>
                  <th scope="row">
                    <button
                      className="player-name-button"
                      onClick={() => {
                        setSelectedPlayer(player)
                        setCurrentPage('dashboard')
                      }}
                    >
                      {player.name ?? 'Name unavailable'}
                    </button>
                  </th>
                  {PLAYER_STATS.filter(({ key }) => visiblePlayerStats.includes(key)).map(({ key }) => (
                    <td key={key}>{formatStat(player[key], key)}</td>
                  ))}
                </tr>
              ))}
              {filteredPlayers.length === 0 && (
                <tr>
                  <td colSpan={PLAYER_STATS.filter(({ key }) => visiblePlayerStats.includes(key)).length + 2}>No players match your search or minimum-games filter. Try changing or clearing the filters.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="data-note">Showing {filteredPlayers.length} of {players.length} players. Select a row to open that player's details.</p>

        <section className="comparison-section">
          <div className="page-heading">
            <h2>Compare Players</h2>
            <p>Compare season averages using the available roster statistics.</p>
          </div>
          <div className="comparison-selectors">
            {comparisonNumbers.map((number, index) => (
              <label key={index}>
                Player {index + 1}
                <select
                  value={number}
                  onChange={(event) => {
                    setComparisonNumbers((current) =>
                      current.map((value, playerIndex) =>
                        playerIndex === index ? event.target.value : value,
                      ),
                    )
                  }}
                >
                  <option value="">Choose a player</option>
                  {players.map((player) => (
                    <option key={player.number} value={String(player.number)}>
                      #{player.number} {player.name}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {comparisonPlayers.every(Boolean) ? (
            <div className="table-scroll">
              <table className="player-stats-table comparison-table">
                <thead>
                  <tr>
                    <th scope="col">Statistic</th>
                    {comparisonPlayers.map((player) => (
                      <th scope="col" key={player.number}>{player.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PLAYER_STATS.filter(({ key }) => visiblePlayerStats.includes(key)).map(({ key, label }) => (
                    <tr key={key}>
                      <th scope="row">{label}</th>
                      {comparisonPlayers.map((player) => (
                        <td key={player.number}>{formatStat(player[key], key)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="data-note">Choose two players to see their stats side by side.</p>
          )}
        </section>
      </>
    )
  }

  const renderStatisticsPage = () => {
    if (isTeamStatsLoading) {
      return <LoadingMessage message={`Loading ${selectedSchool.name} team statistics...`} />
    }

    if (teamStatsError) {
      return (
        <ErrorMessage
          message="We couldn't retrieve team statistics. Check that the Django backend is running, then try again."
          onRetry={handleRetry}
        />
      )
    }

    if (!teamStats) {
      return (
        <EmptyMessage
          title="No team statistics available"
          message={`There are currently no team statistics to display for ${selectedSchool.name}.`}
        />
      )
    }

    const leaders = LEADERS.map((leader) => ({
      ...leader,
      player: players.reduce((best, player) =>
        !best || Number(player[leader.key] ?? 0) > Number(best[leader.key] ?? 0)
          ? player
          : best,
      null),
    }))

    return (
      <>
        <StatSelector
          title="Customize Team Statistics"
          stats={TEAM_STATS}
          selectedStats={visibleTeamStats}
          onChange={setVisibleTeamStats}
        />
        <div className="stats-grid">
          {TEAM_STATS.filter(({ key }) => visibleTeamStats.includes(key)).map(({ key, label }) => (
            <div className="stat-card" key={key}>
              <span>{label}</span>
              <strong>{formatStat(teamStats[key], key)}</strong>
            </div>
          ))}
        </div>
        <section className="team-comparison-charts">
          <div className="page-heading">
            <h2>Horizon League Team Comparisons</h2>
            <p>The selected school is highlighted in each chart.</p>
          </div>
          {allTeamStatsLoading ? (
            <LoadingMessage message="Loading team comparison charts..." />
          ) : allTeamStatsError ? (
            <ErrorMessage message={allTeamStatsError} onRetry={handleRetry} />
          ) : (
            COMPARISON_STATS.map((stat) => (
              <TeamComparisonChart
                key={stat.key}
                title={stat.label}
                statKey={stat.key}
                unit={stat.unit}
                teams={allTeamStats}
                selectedSchoolId={selectedSchoolId}
              />
            ))
          )}
        </section>
        <section className="leaderboard-section">
          <div className="page-heading">
            <h2>Player Leaders</h2>
            <p>Season leaders among players in the workbook.</p>
          </div>
          <div className="leaderboard-grid">
            {leaders.map(({ key, label, player, unit }) => (
              <article className="leader-card" key={key}>
                <span>{label}</span>
                {player ? (
                  <>
                    <h3>{player.name}</h3>
                    <p>#{player.number} · {formatStat(player[key], key)} {unit}</p>
                  </>
                ) : (
                  <p>No player data available.</p>
                )}
              </article>
            ))}
          </div>
        </section>
        <p className="data-note">Team averages and player leaders are based on the season statistics in your workbook.</p>
      </>
    )
  }

  const renderStandingsPage = () => {
    if (standingsData.loading) {
      return <LoadingMessage message="Loading Horizon League standings…" />
    }

    if (standingsData.error) {
      return <ErrorMessage message={standingsData.error} onRetry={handleRetry} />
    }

    return (
      <section className="standings-section" aria-label="Horizon League standings">
        <div className="table-scroll standings-table-scroll" tabIndex={0}>
          <table className="player-stats-table standings-table">
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">School</th>
                <th scope="col">Conference wins</th>
                <th scope="col">Conference losses</th>
                <th scope="col">Win percentage</th>
              </tr>
            </thead>
            <tbody>
              {standingsData.rows.map((row, index) => (
                <tr key={row.id} className={row.id === selectedSchoolId ? 'selected-standing' : ''}>
                  <td>{index + 1}</td>
                  <td>
                    <span className="standing-school">
                      <img src={row.logo} alt="" />
                      {row.name}
                    </span>
                  </td>
                  <td>{row.wins}</td>
                  <td>{row.losses}</td>
                  <td>{row.percentage ? row.percentage.toFixed(3).replace(/^0/, '') : '.000'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="data-note">
          Standings are calculated from completed games against other Horizon League schools in the cached schedule data.
        </p>
      </section>
    )
  }

  const renderSchedulePage = () => {
    if (scheduleData.schoolId !== selectedSchoolId || scheduleData.loading) {
      return <LoadingMessage message={`Loading ${selectedSchool.name} schedule…`} />
    }

    if (scheduleData.error) {
      return (
        <div className="schedule-empty-state" role="status">
          <h3>Schedule not available yet</h3>
          <p>
            An administrator can use <strong>Refresh schedules</strong> to load
            official schedules and results for all 12 schools.
          </p>
          <p>{scheduleData.error}</p>
        </div>
      )
    }

    const visibleGames = scheduleData.games.filter((game) =>
      scheduleFilter === 'all' || game.status === scheduleFilter
    )
    const completedCount = scheduleData.games.filter(
      (game) => game.status === 'completed',
    ).length
    const upcomingCount = scheduleData.games.length - completedCount

    return (
      <>
        <div className="schedule-summary">
          <div>
            <h3>{scheduleData.season || `${selectedSchool.name} schedule`}</h3>
            <p>
              {completedCount} results <span aria-hidden="true">·</span> {upcomingCount} upcoming
            </p>
          </div>
          <div className="schedule-summary-meta">
            <span>Updated {new Intl.DateTimeFormat(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short',
            }).format(new Date(scheduleData.updatedAt))}</span>
            <a href={scheduleData.sourceUrl} target="_blank" rel="noreferrer">
              Official schedule
            </a>
          </div>
        </div>
        <div className="schedule-filters" aria-label="Filter games">
          {SCHEDULE_FILTERS.map((filter) => (
            <button
              type="button"
              key={filter.id}
              className={scheduleFilter === filter.id ? 'active' : ''}
              aria-pressed={scheduleFilter === filter.id}
              onClick={() => setScheduleFilter(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>
        {visibleGames.length === 0 ? (
          <div className="schedule-empty-state">
            <p>No {scheduleFilter === 'completed' ? 'results' : 'upcoming games'} are listed right now.</p>
          </div>
        ) : (
          <div className="schedule-list">
            {visibleGames.map((game) => (
              <article className="schedule-game-card" key={game.id}>
                <div className="schedule-game-date">
                  <strong>{game.date || 'Date TBA'}</strong>
                  {game.time && <span>{game.time}</span>}
                </div>
                <div className="schedule-game-matchup">
                  <span className={`schedule-venue-tag ${game.home_away}`}>
                    {game.home_away === 'home' ? 'HOME' : game.home_away === 'away' ? 'AWAY' : 'NEUTRAL'}
                  </span>
                  <h3>{game.opponent}</h3>
                  {game.location && <p>{game.location}</p>}
                </div>
                <div className={`schedule-game-result ${game.status}`}>
                  {game.result || 'Upcoming'}
                </div>
              </article>
            ))}
          </div>
        )}
      </>
    )
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div>
            <h1>Horizon League Basketball Dashboard</h1>
            <p>Player Statistics &amp; Performance</p>
            <p className="dashboard-update-time" role={workbookStatus.error ? 'alert' : 'status'}>
              {workbookStatus.schoolId !== selectedSchoolId || !workbookStatus.lastUpdated
                ? workbookStatus.error && workbookStatus.schoolId === selectedSchoolId
                  ? 'Statistics update time unavailable'
                  : 'Checking statistics update time…'
                : `Statistics last updated ${new Intl.DateTimeFormat(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).format(new Date(workbookStatus.lastUpdated))}`}
            </p>
          </div>
          <div className="header-tools">
            <img
              src={selectedSchool.logo}
              alt={`${selectedSchool.name} athletics logo`}
              className="school-header-logo"
              onError={(event) => { event.currentTarget.style.visibility = 'hidden' }}
            />
            <label className="school-picker">
              School
              <select
                aria-label="Select a school"
                value={selectedSchoolId}
                onChange={(event) => {
                  setSelectedSchoolId(event.target.value)
                  setSelectedPlayer(null)
                }}
              >
                {SCHOOLS.map((school) => (
                  <option key={school.id} value={school.id}>
                    {school.name}{school.dataAvailable ? ' — data available' : ' — data not available'}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="icon-action favorite-school-button"
              aria-label={favoriteSchools.includes(selectedSchoolId) ? 'Remove school from favorites' : 'Add school to favorites'}
              aria-pressed={favoriteSchools.includes(selectedSchoolId)}
              onClick={toggleFavoriteSchool}
            >
              {favoriteSchools.includes(selectedSchoolId) ? '★' : '☆'}
            </button>
            <button
              type="button"
              className="icon-action theme-toggle"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? 'Dark' : 'Light'}
            </button>
          </div>
        </div>
      </header>

      <section className="admin-bar" aria-label="Administrator controls">
        {!adminSession.username ? (
          <button
            type="button"
            className="admin-toggle"
            onClick={() => {
              setAdminPanelOpen((open) => !open)
              setAdminMessage('')
            }}
            disabled={adminSession.loading}
          >
            {adminPanelOpen ? 'Close admin login' : 'Admin login'}
          </button>
        ) : (
          <div className="admin-controls">
            <span>Signed in as <strong>{adminSession.username}</strong></span>
            <button type="button" onClick={handleScrapeAll} disabled={adminBusy}>
              {adminBusy ? 'Scraping…' : 'Scrape all schools'}
            </button>
            <button type="button" onClick={handleScrapeSchedules} disabled={adminBusy}>
              {adminBusy ? 'Refreshing…' : 'Refresh schedules'}
            </button>
            <button type="button" className="admin-secondary" onClick={handleAdminLogout} disabled={adminBusy}>
              Log out
            </button>
          </div>
        )}

        {adminPanelOpen && !adminSession.username && (
          <form className="admin-login-form" onSubmit={handleAdminLogin}>
            <label>
              Staff username
              <input
                autoComplete="username"
                required
                value={adminUsername}
                onChange={(event) => setAdminUsername(event.target.value)}
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                value={adminPassword}
                onChange={(event) => setAdminPassword(event.target.value)}
              />
            </label>
            <button type="submit" disabled={adminBusy || !adminSession.csrfToken}>
              {adminBusy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}
        {adminMessage && <p className="admin-message" role="status">{adminMessage}</p>}
        {adminSession.error && adminPanelOpen && (
          <p className="admin-message" role="alert">
            Could not connect to the backend: {adminSession.error}
          </p>
        )}
        {scrapeResults?.failed.length > 0 && (
          <ul className="admin-scrape-errors" role="alert">
            {scrapeResults.failed.map(({ school, error }) => (
              <li key={school}><strong>{school}:</strong> {error}</li>
            ))}
          </ul>
        )}
        {scheduleScrapeResults?.failed.length > 0 && (
          <ul className="admin-scrape-errors" role="alert">
            {scheduleScrapeResults.failed.map(({ school, error }) => (
              <li key={school}><strong>{school} schedule:</strong> {error}</li>
            ))}
          </ul>
        )}
      </section>

      <nav className="dashboard-nav">
        <button
          className={`nav-button ${currentPage === 'dashboard' ? 'active' : ''}`}
          onClick={() => handlePageChange('dashboard')}
        >
          Dashboard
        </button>
        <button
          className={`nav-button ${currentPage === 'players' ? 'active' : ''}`}
          onClick={() => handlePageChange('players')}
        >
          Players
        </button>
        <button
          className={`nav-button ${currentPage === 'statistics' ? 'active' : ''}`}
          onClick={() => handlePageChange('statistics')}
        >
          Statistics
        </button>
        <button
          className={`nav-button ${currentPage === 'standings' ? 'active' : ''}`}
          onClick={() => handlePageChange('standings')}
        >
          Standings
        </button>
        <button
          className={`nav-button ${currentPage === 'schedule' ? 'active' : ''}`}
          onClick={() => handlePageChange('schedule')}
        >
          Schedule &amp; Results
        </button>
      </nav>

      <main className="dashboard-content">
        {selectedSchool.dataAvailable !== true ? (
          <section className="full-page">
            <div className="school-unavailable" role="status">
              <h2>{selectedSchool.name} statistics are not available yet</h2>
              <p>
                The scraper configuration includes {selectedSchool.name}, but
                this project currently has statistics data only for Northern
                Kentucky. Select Northern Kentucky to view the available
                roster and season stats.
              </p>
            </div>
          </section>
        ) : currentPage === 'players' ? (
          <section className="full-page">
            <div className="page-heading">
              <h2>{selectedSchool.name} Men's Basketball Players</h2>
              <p>Search, filter, sort, and compare the available player season stats.</p>
            </div>
            {renderPlayersPage()}
          </section>
        ) : currentPage === 'statistics' ? (
          <section className="full-page">
            <div className="page-heading">
              <h2>Team Statistics</h2>
              <p>{selectedSchool.name} men's basketball season averages and player leaders.</p>
            </div>
            {renderStatisticsPage()}
          </section>
        ) : currentPage === 'standings' ? (
          <section className="full-page">
            <div className="page-heading">
              <h2>Horizon League Standings</h2>
              <p>Conference records calculated from cached results.</p>
            </div>
            {renderStandingsPage()}
          </section>
        ) : currentPage === 'schedule' ? (
          <section className="full-page">
            <div className="page-heading">
              <h2>{selectedSchool.name} Schedule &amp; Results</h2>
              <p>Upcoming games and completed results from the official athletics schedule.</p>
            </div>
            {renderSchedulePage()}
          </section>
        ) : (
          <>
            <aside className="sidebar">
              <h2>Players</h2>
              <p className="sidebar-description">Select a player to view their statistics.</p>
              <div className="player-list">{renderPlayerList()}</div>
            </aside>
            <section className="main-panel">{renderPlayerDetails()}</section>
          </>
        )}
      </main>
      <footer className="dashboard-footer">
        <p>Horizon League Basketball Dashboard</p>
        <p>Statistics and schedules sourced from official athletics websites.</p>
      </footer>
    </div>
  )
}

export default App
