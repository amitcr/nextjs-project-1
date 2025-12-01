'use client';

import Image from "next/image";

const ExploreBtn = () => {
    return (
        
        <button type="button" id="explore-btn" onClick={ () => console.log("clicked")} className="mt-7 mx-auto">
            <a href="#events">Explore Events</a>
            {/* <Image src="/icons/arrow-down.svg" alt="down arrow" width={24} height={24} className="inline-block ml-2 animate-bounce" /> */}
            <Image src="/icons/arrow-down.svg" alt="down arrow" width={24} height={24} />
        </button>
    );
}

export default ExploreBtn;