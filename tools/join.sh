ffmpeg -v error -y -i p1.mp4 -i ../v10.mp4 -i p3.mp4 -i p5.mp4 -filter_complex "
[1:v]split=2[x][y];
[0:v]setpts=N/30/TB,fps=30,format=yuv420p,settb=1/30[a];
[x]trim=start_frame=364:end_frame=1382,setpts=N/30/TB,fps=30,format=yuv420p,settb=1/30[b];
[a][b]xfade=transition=fade:duration=0.366667:offset=13.7[ab];
[2:v]setpts=N/30/TB,fps=30,format=yuv420p,settb=1/30[c];
[y]trim=start_frame=1488:end_frame=2434,setpts=N/30/TB,fps=30,format=yuv420p,settb=1/30[d];
[3:v]setpts=N/30/TB,fps=30,format=yuv420p,settb=1/30[e];
[ab][c]xfade=transition=fade:duration=0.166667:offset=47.466667[abc];
[abc][d]xfade=transition=fade:duration=0.333333:offset=57.1[abcd];
[abcd][e]xfade=transition=fade:duration=0.166667:offset=88.466667,setsar=1[v]" -map "[v]" -c:v libx264 -preset medium -crf 21 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "Nebula Short v11.mp4"
