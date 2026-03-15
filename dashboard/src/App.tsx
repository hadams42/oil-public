import { createHashRouter, RouterProvider } from "react-router";
import { PageShell } from "@/components/layout/PageShell";
import Overview from "@/pages/Overview";
import NetworkExplorer from "@/pages/NetworkExplorer";
import ScenarioSimulator from "@/pages/ScenarioSimulator";
import SupplyRiskAnalysis from "@/pages/SupplyRiskAnalysis";
import ChokepointAnalysis from "@/pages/ChokepointAnalysis";
import CountryProfile from "@/pages/CountryProfile";
import ResilienceOutlook from "@/pages/ResilienceOutlook";
import MapView from "@/pages/MapView";

const router = createHashRouter([
  {
    element: <PageShell />,
    children: [
      { index: true, element: <Overview /> },
      { path: "network", element: <NetworkExplorer /> },
      { path: "map", element: <MapView /> },
      { path: "scenarios", element: <ScenarioSimulator /> },
      { path: "supply-risk", element: <SupplyRiskAnalysis /> },
      { path: "chokepoints", element: <ChokepointAnalysis /> },
      { path: "country/:entity", element: <CountryProfile /> },
      { path: "resilience", element: <ResilienceOutlook /> },
    ],
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
