import EventCard from "@/components/EventCard";
import ExploreBtn from "@/components/ExploreBtn";
import { events } from "@/lib/constants";

const Home = () => {
  return (
    <section>
      <h1 className="text-center">Welcome to your Dev Events!<br/>Attend before you miss it!</h1>
      <p className="text-center mt-5">Create, Attend, and Enjoy with everyone else.</p>

      <ExploreBtn />

      <div className="mt-20 sapce-y-7">
        <h3>Featured Events</h3>
        <ul className="events mt-5">
          {events.map( (event) => (
            <li key={event.title}>
              <EventCard  {...event} />
            </li>
          ) )}
        </ul>
      </div>
    </section>
  )
}

export default Home;
