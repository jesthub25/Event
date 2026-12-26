package org.jestron.event.game;

import org.bukkit.GameMode;

import java.util.UUID;

public final class Participant {

    public enum State {
        /** Bekleme alanında; bu turu geçti, sonraki turu bekliyor */
        WAITING,
        /** Bekleme alanında; bu turda henüz maç yapmadı */
        QUEUED,
        /** Odada maçta */
        IN_MATCH,
        /** Maçını kaybetti ama bekletiliyor: 3.lük maçı ya da açıkta kalanla tekrar maç */
        HELD,
        /** Elendi / ayrıldı */
        ELIMINATED
    }

    public final UUID uuid;
    public final String name;
    public State state = State.WAITING;
    public int kills;
    public int matchesPlayed;
    public int byes;
    /** Son geçtiği tur */
    public int advancedRound;
    public int eliminatedRound;
    /** Aynı turda elenenler arasında: 3.lük maçını kazanan 2, kaybeden 1 */
    public int placeBonus;
    public int eliminationIndex = -1;
    public boolean champion;
    /** Hile kontrolüne alındı: sıralamaya ve ödüllere girmez */
    public boolean disqualified;
    public Match match;
    /** Katılmadan önceki oyun modu (çıkışta geri verilir) */
    public final GameMode gameMode;

    public Participant(UUID uuid, String name, GameMode gameMode) {
        this.uuid = uuid;
        this.name = name;
        this.gameMode = gameMode;
    }

    /** Eventin içinde mi (bekletilenler dahil) */
    public boolean active() {
        return state != State.ELIMINATED;
    }

    /** Şampiyonluk yarışında mı */
    public boolean contender() {
        return state == State.WAITING || state == State.QUEUED || state == State.IN_MATCH;
    }

    public boolean inLiveMatch() {
        return state == State.IN_MATCH && match != null && match.started && !match.ended;
    }
}
