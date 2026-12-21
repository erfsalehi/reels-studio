"""Offline DSP tests with synthetic tones. No checkpoint, cloud service or GPU."""
import hashlib
import json
from pathlib import Path
import tempfile
import unittest

import numpy as np
import soundfile as sf

from mix_foley import render, SR


class TestFoley(unittest.TestCase):
    def test_padding_loop_ducking_and_recovery(self):
        with tempfile.TemporaryDirectory() as d:
            clip, output = Path(d)/"take.wav", Path(d)/"out.wav"
            sf.write(clip, np.sin(2*np.pi*440*np.arange(SR)/SR)*.8, SR)
            meta = dict(params=dict(seconds=1, prompt="sample", seed=1),
                        sha256=hashlib.sha256(clip.read_bytes()).hexdigest())
            clip.with_suffix(".json").write_text(json.dumps(meta))
            cue = dict(file=str(clip), at=.25, trim=0, lowpass=5000, gainDb=-16,
                       pan=.25, fade=.1, seconds=4, definition=[1,"sample"],seed=1)
            doc = dict(frames=120, fps=30, cues=[cue],
                       words=[dict(start=.51,end=.7)], out=str(output), audition=False)
            render(doc)
            data,rate=sf.read(output)
            self.assertEqual((rate,data.shape),(SR,(4*SR,2)))
            self.assertEqual(np.abs(data[:SR//4]).max(),0)
            self.assertLess(np.abs(data[-1]).max(),.0001)
            self.assertLess(np.abs(np.diff(data[:,0])).max(),.02)
            self.assertLess(data[int(.54*SR):int(.61*SR)].std(),data[int(.38*SR):int(.45*SR)].std())
            self.assertLess(data[:,0].std(),data[:,1].std())
            voice = Path(d)/"voice.wav"
            sf.write(voice,np.full(SR,.1,dtype="float32"), SR)
            doc["preview"]=dict(vo=str(voice),offset=1,voVolume=.5,musicGain=[0.0]*120,
                                music=str(clip),soundVolume=1)
            render(doc)
            preview,_=sf.read(output)
            delta=preview-data
            self.assertLess(np.abs(delta[:SR]).max(),1e-6)
            self.assertAlmostEqual(delta[SR:2*SR].mean(),.05,places=4)
            self.assertLess(np.abs(delta[2*SR:]).max(),1e-6)
            old=output.read_bytes()
            clip.write_bytes(b"broken")
            with self.assertRaises(ValueError):
                render(doc)
            self.assertEqual(output.read_bytes(),old)


if __name__ == "__main__":
    unittest.main()
