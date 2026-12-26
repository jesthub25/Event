package org.jestron.event.game;

import org.jestron.event.model.EventDef;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Çalışan tek bir event oturumu. */
public final class EventSession {

    public enum Phase {JOIN, RUNNING, ENDED}

    public final EventDef def;
    public Phase phase = Phase.JOIN;
    public int joinLeft;
    public final int joinTotal;
    public int round;
    /** Bu turdaki dalga numarası */
    public int wave;
    public boolean roundTransition;
    /** Tur 4 kişiyle başladı: kaybedenler 3.lük maçına kalır */
    public boolean semi;
    /** Finale kalan biri hile kontrolüne alındı: yeri 3.lük maçının kazananına geçer */
    public boolean vacancy;
    public int eliminationCounter;
    public final Map<UUID, Participant> participants = new LinkedHashMap<>();
    /** Bu turda henüz maç yapmamış olanlar (sırayla eşleşir) */
    public final List<Participant> pending = new ArrayList<>();
    /** Bekletilen kaybedenler, ölüm sırasıyla */
    public final List<Participant> held = new ArrayList<>();
    /** oda anahtarı -> maç */
    public final Map<String, Match> matches = new HashMap<>();

    public EventSession(EventDef def, int joinSeconds) {
        this.def = def;
        this.joinLeft = joinSeconds;
        this.joinTotal = joinSeconds;
    }

    public Participant get(UUID uuid) {
        return uuid == null ? null : participants.get(uuid);
    }

    /** Şampiyonluk yarışındaki oyuncu sayısı */
    public int aliveCount() {
        int c = 0;
        for (Participant p : participants.values()) if (p.contender()) c++;
        return c;
    }
}
