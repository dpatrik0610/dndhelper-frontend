import { useEffect } from "react";
import { loadCharacters } from "@utils/loadCharacter";

export function useBootstrapCharacters(userId: string | null, characterCount: number) {
  useEffect(() => {
    const fetchCharacters = async () => {
      if (userId && characterCount === 0) {
        await loadCharacters();
      }
    };
    fetchCharacters();
  }, [userId, characterCount]);
}
