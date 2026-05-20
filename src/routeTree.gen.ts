import { Route as rootRouteImport } from './routes/__root'
import { Route as AppRouteImport } from './routes/app'
import { Route as IndexRouteImport } from './routes/index'
import { Route as AppIndexRouteImport } from './routes/app.index'
import { Route as AppSimulationRouteImport } from './routes/app.simulation'
import { Route as AppSettingsRouteImport } from './routes/app.settings'
import { Route as AppReportsRouteImport } from './routes/app.reports'
import { Route as AppPipelineRouteImport } from './routes/app.pipeline'
import { Route as AppMapsRouteImport } from './routes/app.maps'
import { Route as AppGenomeRouteImport } from './routes/app.genome'
import { Route as AppFeedRouteImport } from './routes/app.feed'
import { Route as AppEvidenceRouteImport } from './routes/app.evidence'
import { Route as AppConflictsRouteImport } from './routes/app.conflicts'

const AppRoute = AppRouteImport.update({
  id: '/app',
  path: '/app',
  getParentRoute: () => rootRouteImport,
} as any)
const IndexRoute = IndexRouteImport.update({
  id: '/',
  path: '/',
  getParentRoute: () => rootRouteImport,
} as any)
const AppIndexRoute = AppIndexRouteImport.update({
  id: '/',
  path: '/',
  getParentRoute: () => AppRoute,
} as any)
const AppSimulationRoute = AppSimulationRouteImport.update({
  id: '/simulation',
  path: '/simulation',
  getParentRoute: () => AppRoute,
} as any)
const AppSettingsRoute = AppSettingsRouteImport.update({
  id: '/settings',
  path: '/settings',
  getParentRoute: () => AppRoute,
} as any)
const AppReportsRoute = AppReportsRouteImport.update({
  id: '/reports',
  path: '/reports',
  getParentRoute: () => AppRoute,
} as any)
const AppPipelineRoute = AppPipelineRouteImport.update({
  id: '/pipeline',
  path: '/pipeline',
  getParentRoute: () => AppRoute,
} as any)
const AppMapsRoute = AppMapsRouteImport.update({
  id: '/maps',
  path: '/maps',
  getParentRoute: () => AppRoute,
} as any)
const AppGenomeRoute = AppGenomeRouteImport.update({
  id: '/genome',
  path: '/genome',
  getParentRoute: () => AppRoute,
} as any)
const AppFeedRoute = AppFeedRouteImport.update({
  id: '/feed',
  path: '/feed',
  getParentRoute: () => AppRoute,
} as any)
const AppEvidenceRoute = AppEvidenceRouteImport.update({
  id: '/evidence',
  path: '/evidence',
  getParentRoute: () => AppRoute,
} as any)
const AppConflictsRoute = AppConflictsRouteImport.update({
  id: '/conflicts',
  path: '/conflicts',
  getParentRoute: () => AppRoute,
} as any)

export interface FileRoutesByFullPath {
  '/': typeof IndexRoute
  '/app': typeof AppRouteWithChildren
  '/app/conflicts': typeof AppConflictsRoute
  '/app/evidence': typeof AppEvidenceRoute
  '/app/feed': typeof AppFeedRoute
  '/app/genome': typeof AppGenomeRoute
  '/app/maps': typeof AppMapsRoute
  '/app/pipeline': typeof AppPipelineRoute
  '/app/reports': typeof AppReportsRoute
  '/app/settings': typeof AppSettingsRoute
  '/app/simulation': typeof AppSimulationRoute
  '/app/': typeof AppIndexRoute
}
export interface FileRoutesByTo {
  '/': typeof IndexRoute
  '/app/conflicts': typeof AppConflictsRoute
  '/app/evidence': typeof AppEvidenceRoute
  '/app/feed': typeof AppFeedRoute
  '/app/genome': typeof AppGenomeRoute
  '/app/maps': typeof AppMapsRoute
  '/app/pipeline': typeof AppPipelineRoute
  '/app/reports': typeof AppReportsRoute
  '/app/settings': typeof AppSettingsRoute
  '/app/simulation': typeof AppSimulationRoute
  '/app': typeof AppIndexRoute
}
export interface FileRoutesById {
  __root__: typeof rootRouteImport
  '/': typeof IndexRoute
  '/app': typeof AppRouteWithChildren
  '/app/conflicts': typeof AppConflictsRoute
  '/app/evidence': typeof AppEvidenceRoute
  '/app/feed': typeof AppFeedRoute
  '/app/genome': typeof AppGenomeRoute
  '/app/maps': typeof AppMapsRoute
  '/app/pipeline': typeof AppPipelineRoute
  '/app/reports': typeof AppReportsRoute
  '/app/settings': typeof AppSettingsRoute
  '/app/simulation': typeof AppSimulationRoute
  '/app/': typeof AppIndexRoute
}
export interface FileRouteTypes {
  fileRoutesByFullPath: FileRoutesByFullPath
  fullPaths:
    | '/'
    | '/app'
    | '/app/conflicts'
    | '/app/evidence'
    | '/app/feed'
    | '/app/genome'
    | '/app/maps'
    | '/app/pipeline'
    | '/app/reports'
    | '/app/settings'
    | '/app/simulation'
    | '/app/'
  fileRoutesByTo: FileRoutesByTo
  to:
    | '/'
    | '/app/conflicts'
    | '/app/evidence'
    | '/app/feed'
    | '/app/genome'
    | '/app/maps'
    | '/app/pipeline'
    | '/app/reports'
    | '/app/settings'
    | '/app/simulation'
    | '/app'
  id:
    | '__root__'
    | '/'
    | '/app'
    | '/app/conflicts'
    | '/app/evidence'
    | '/app/feed'
    | '/app/genome'
    | '/app/maps'
    | '/app/pipeline'
    | '/app/reports'
    | '/app/settings'
    | '/app/simulation'
    | '/app/'
  fileRoutesById: FileRoutesById
}
export interface RootRouteChildren {
  IndexRoute: typeof IndexRoute
  AppRoute: typeof AppRouteWithChildren
}

declare module '@tanstack/react-router' {
  interface FileRoutesByPath {
    '/app': {
      id: '/app'
      path: '/app'
      fullPath: '/app'
      preLoaderRoute: typeof AppRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/': {
      id: '/'
      path: '/'
      fullPath: '/'
      preLoaderRoute: typeof IndexRouteImport
      parentRoute: typeof rootRouteImport
    }
    '/app/': {
      id: '/app/'
      path: '/'
      fullPath: '/app/'
      preLoaderRoute: typeof AppIndexRouteImport
      parentRoute: typeof AppRoute
    }
    '/app/simulation': {
      id: '/app/simulation'
      path: '/simulation'
      fullPath: '/app/simulation'
      preLoaderRoute: typeof AppSimulationRouteImport
      parentRoute: typeof AppRoute
    }
    '/app/settings': {
      id: '/app/settings'
      path: '/settings'
      fullPath: '/app/settings'
      preLoaderRoute: typeof AppSettingsRouteImport
      parentRoute: typeof AppRoute
    }
    '/app/reports': {
      id: '/app/reports'
      path: '/reports'
      fullPath: '/app/reports'
      preLoaderRoute: typeof AppReportsRouteImport
      parentRoute: typeof AppRoute
    }
    '/app/pipeline': {
      id: '/app/pipeline'
      path: '/pipeline'
      fullPath: '/app/pipeline'
      preLoaderRoute: typeof AppPipelineRouteImport
      parentRoute: typeof AppRoute
    }
    '/app/maps': {
      id: '/app/maps'
      path: '/maps'
      fullPath: '/app/maps'
      preLoaderRoute: typeof AppMapsRouteImport
      parentRoute: typeof AppRoute
    }
    '/app/genome': {
      id: '/app/genome'
      path: '/genome'
      fullPath: '/app/genome'
      preLoaderRoute: typeof AppGenomeRouteImport
      parentRoute: typeof AppRoute
    }
    '/app/feed': {
      id: '/app/feed'
      path: '/feed'
      fullPath: '/app/feed'
      preLoaderRoute: typeof AppFeedRouteImport
      parentRoute: typeof AppRoute
    }
    '/app/evidence': {
      id: '/app/evidence'
      path: '/evidence'
      fullPath: '/app/evidence'
      preLoaderRoute: typeof AppEvidenceRouteImport
      parentRoute: typeof AppRoute
    }
    '/app/conflicts': {
      id: '/app/conflicts'
      path: '/conflicts'
      fullPath: '/app/conflicts'
      preLoaderRoute: typeof AppConflictsRouteImport
      parentRoute: typeof AppRoute
    }
  }
}

interface AppRouteChildren {
  AppConflictsRoute: typeof AppConflictsRoute
  AppEvidenceRoute: typeof AppEvidenceRoute
  AppFeedRoute: typeof AppFeedRoute
  AppGenomeRoute: typeof AppGenomeRoute
  AppMapsRoute: typeof AppMapsRoute
  AppPipelineRoute: typeof AppPipelineRoute
  AppReportsRoute: typeof AppReportsRoute
  AppSettingsRoute: typeof AppSettingsRoute
  AppSimulationRoute: typeof AppSimulationRoute
  AppIndexRoute: typeof AppIndexRoute
}

const AppRouteChildren: AppRouteChildren = {
  AppConflictsRoute: AppConflictsRoute,
  AppEvidenceRoute: AppEvidenceRoute,
  AppFeedRoute: AppFeedRoute,
  AppGenomeRoute: AppGenomeRoute,
  AppMapsRoute: AppMapsRoute,
  AppPipelineRoute: AppPipelineRoute,
  AppReportsRoute: AppReportsRoute,
  AppSettingsRoute: AppSettingsRoute,
  AppSimulationRoute: AppSimulationRoute,
  AppIndexRoute: AppIndexRoute,
}

const AppRouteWithChildren = AppRoute._addFileChildren(AppRouteChildren)

const rootRouteChildren: RootRouteChildren = {
  IndexRoute: IndexRoute,
  AppRoute: AppRouteWithChildren,
}
export const routeTree = rootRouteImport
  ._addFileChildren(rootRouteChildren)
  ._addFileTypes<FileRouteTypes>()

import type { getRouter } from './router.tsx'
import type { startInstance } from './start.ts'
declare module '@tanstack/react-start' {
  interface Register {
    ssr: true
    router: Awaited<ReturnType<typeof getRouter>>
    config: Awaited<ReturnType<typeof startInstance.getOptions>>
  }
}
