import styles from "./vibe.module.css";

export function Vibe() {
  return (
    <div>
      <div className={styles.pair_main}>
        <h2 className={styles.h_main}>
          <span
            className={styles.vibe_heading + " " + styles.vibe_heading_left}
          >
            What I listen
          </span>
          <span className={styles.vibe_connector}> while </span>
          <span
            className={styles.vibe_heading + " " + styles.vibe_heading_right}
          >
            reading
          </span>
        </h2>
        {renderPairs()}
      </div>
    </div>
  );
}

function renderPairs() {
  return song_pairs.map((pair) => (
    <div key={pair.song} className={styles.spec_row}>
      <nav className={styles.song}>{pair.song}</nav>
      <nav className={styles.book}>{pair.book}</nav>
    </div>
  ));
}

const song_pairs = [
  
  {song: "Song A", book: "Book Name Bla Bla A"},
  {song: "Song B", book: "Book Name Bla Bla B"},
  {song: "Song C", book: "Book Name Bla Bla C"},
  
];
