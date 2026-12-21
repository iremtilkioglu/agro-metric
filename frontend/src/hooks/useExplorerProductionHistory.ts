import { useMemo } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { productionMapQueryOptions } from '../lib/api/queries'

export function useExplorerProductionHistory(
  crop: string | null,
  years: readonly number[],
) {
  const queryClient = useQueryClient()

  const history = useQueries({
    queries: crop
      ? years.map((year) => ({
          ...productionMapQueryOptions({
            crop_code: crop,
            year,
          }),
          staleTime: 30 * 60 * 1000,
        }))
      : [],
    combine: (results) => ({
      annualResults: results.flatMap(
        (result) => result.data ? [result.data] : [],
      ),
      data: results.flatMap(
        (result) => result.data?.data ?? [],
      ),
      isPending: results.some(
        (result) => result.isPending,
      ),
      isError: results.some(
        (result) => result.isError,
      ),
      isComplete:
        results.length > 0 &&
        results.every(
          (result) => result.isSuccess,
        ),
    }),
  })

  const production = useMemo(
    () => history.isComplete ? history.data : [],
    [history.isComplete, history.data],
  )

  return {
    ...history,
    production,
    retry: () => {
      if (!crop) return

      for (const year of years) {
        void queryClient.refetchQueries({
          queryKey: productionMapQueryOptions({
            crop_code: crop,
            year,
          }).queryKey,
          exact: true,
          type: 'active',
        })
      }
    },
  }
}
