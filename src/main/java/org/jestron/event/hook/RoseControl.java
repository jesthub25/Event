package org.jestron.event.hook;

import org.bukkit.Bukkit;
import org.bukkit.entity.Player;
import org.bukkit.plugin.Plugin;

import java.lang.reflect.Method;
import java.util.UUID;
import java.util.logging.Logger;

/**
 * RoseAC hile kontrolü (SS) sorgusu. RoseAC kurulu olmayabilir: yansımayla bağlanılır.
 * RoseAC yeniden yüklenirse bağ kendiliğinden yenilenir; uymayan sürümde bir kez uyarılır.
 */
public final class RoseControl {

    private final Logger log;
    private Plugin bound;
    private Method controls;
    private Method ofPlayer;
    private Method byStaff;

    public RoseControl(Logger log) {
        this.log = log;
    }

    public boolean active() {
        Plugin rose = Bukkit.getPluginManager().getPlugin("RoseAC");
        if (rose == null || !rose.isEnabled()) return false;
        if (rose != bound) {
            bound = rose;
            controls = null;
            try {
                Method c = rose.getClass().getMethod("controls");
                ofPlayer = c.getReturnType().getMethod("of", UUID.class);
                byStaff = c.getReturnType().getMethod("by", Player.class);
                controls = c;
                log.info("RoseAC hile kontrolune baglanildi.");
            } catch (ReflectiveOperationException | LinkageError e) {
                log.warning("RoseAC hile kontrolune baglanilamadi (surum uymuyor): " + e);
            }
        }
        return controls != null;
    }

    /** Oyuncu şu an hile kontrolünde mi, ya da kontrolü yapan yetkili mi. */
    public boolean isInControl(Player p) {
        if (!active()) return false;
        try {
            Object c = controls.invoke(bound);
            return c != null && (ofPlayer.invoke(c, p.getUniqueId()) != null || byStaff.invoke(c, p) != null);
        } catch (ReflectiveOperationException | RuntimeException | LinkageError e) {
            controls = null;
            log.warning("RoseAC hile kontrolu sorulamadi, baglanti kapatildi: " + e);
            return false;
        }
    }
}
