import { useEffect, useMemo, useState } from 'react'
import { watchDuty, watchLocations, watchProfiles, watchWorkload } from '../services/ticketReadService'
import { buildDirectory } from '../technicians'
import { buildRoster } from '../dispatch'
import { useSubscription } from './useTickets'

export default function useRoster(site, includeAll = false) {
  const duty = useSubscription(includeAll ? watchLocations : watchDuty, includeAll ? 'locations' : 'duty')
  const profiles = useSubscription(watchProfiles, 'profiles')
  const jobs = useSubscription(watchWorkload, 'jobs')
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const rows = useMemo(() => {
    if (duty.data && profiles.data && jobs.data) {
      if (includeAll) return buildDirectory(duty.data, profiles.data, jobs.data)
      return buildRoster(site, duty.data, profiles.data, jobs.data)
    }
  }, [site, includeAll, duty.data, profiles.data, jobs.data])
  return { rows, now, error: duty.error || profiles.error || jobs.error }
}
