import { AsyncState } from './AsyncState'
import styles from './RouteLoadingState.module.css'

export function RouteLoadingState() {
  return (
    <div className={styles.container}>
      <AsyncState state="loading" />
    </div>
  )
}
