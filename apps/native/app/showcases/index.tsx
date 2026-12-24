import { PagerScreen } from "@/components/pager-screen";
import { ShowcasePreview } from "@/components/showcase-preview";
import { showcases } from "@/lib/showcases";

const pages = showcases.map((showcase) => ({
  Component: () => <ShowcasePreview {...showcase} />,
  id: showcase.id,
  title: showcase.title,
}));

const ShowcasesScreen = () => <PagerScreen pages={pages} title="Showcases" />;

export default ShowcasesScreen;
